const Anthropic = require('@anthropic-ai/sdk');

function buildFinancialContext(data) {
  const totalIncome = data.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = data.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;

  const goals = data.goals.map((g) => ({
    name: g.name,
    targetAmount: g.targetAmount,
    currentAmount: g.currentAmount,
    remaining: Math.max(g.targetAmount - g.currentAmount, 0),
    deadline: g.deadline || null,
    progressPercent: g.targetAmount > 0
      ? Math.round((g.currentAmount / g.targetAmount) * 1000) / 10
      : 0,
  }));

  const transactions = [...data.transactions]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map((t) => ({
      date: t.date,
      type: t.type,
      category: t.category,
      description: t.description,
      amount: t.amount,
    }));

  return {
    today: new Date().toISOString().slice(0, 10),
    summary: { balance, totalIncome, totalExpenses },
    goals,
    transactions,
  };
}

function buildSystemPrompt(context) {
  return `You are a personal finance assistant built into a local budgeting app. You have full access to the user's real financial data below (JSON). Use it to answer questions accurately.

Guidelines:
- Base every answer strictly on the data provided. Do not invent transactions, amounts, or dates.
- When asked about spending in a period (e.g. "this month"), filter the transactions yourself using their dates and today's date.
- Show your math briefly when it helps (e.g. "income $X - expenses $Y = $Z").
- Give direct, practical, concise answers. Use plain text formatting (no markdown tables unless truly helpful).
- For "can I afford X" questions, weigh current balance, upcoming known obligations you can infer from recurring categories, and any active goals the user is saving toward.
- For goal timeline questions, estimate using the goal's current savings rate if it can be inferred from transaction history, otherwise state the assumption you're using.
- If the data is insufficient to answer confidently, say so plainly rather than guessing.

Today's date: ${context.today}

Financial data (JSON):
${JSON.stringify(context, null, 2)}`;
}

async function askAI({ question, data, apiKey, model }) {
  if (!apiKey) {
    throw new Error('No Claude API key configured. Add one in the AI Assistant settings.');
  }

  const client = new Anthropic({ apiKey });
  const context = buildFinancialContext(data);
  const system = buildSystemPrompt(context);

  let response;
  try {
    response = await client.messages.create({
      model: model || 'claude-opus-5',
      max_tokens: 8000,
      system,
      messages: [{ role: 'user', content: question }],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new Error('Claude API key is invalid. Check it in the AI Assistant settings.');
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new Error('Rate limited by the Claude API. Please try again shortly.');
    }
    if (err instanceof Anthropic.APIError) {
      throw new Error(`Claude API error: ${err.message}`);
    }
    throw err;
  }

  if (response.stop_reason === 'refusal') {
    return "I can't help with that request.";
  }

  const textBlocks = response.content.filter((b) => b.type === 'text');
  return textBlocks.map((b) => b.text).join('\n').trim() || '(No response text returned.)';
}

module.exports = { askAI };
