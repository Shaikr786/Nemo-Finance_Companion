export const EXPENSE_CATEGORIES = [
  { name: 'Housing', icon: '⌂', color: '#2D8066' },
  { name: 'Groceries', icon: '◉', color: '#81A83E' },
  { name: 'Transport', icon: '↗', color: '#4F85B7' },
  { name: 'Utilities', icon: '✦', color: '#D49A43' },
  { name: 'Shopping', icon: '◇', color: '#AA76A4' },
  { name: 'Entertainment', icon: '♫', color: '#D5786C' },
  { name: 'Subscriptions', icon: '↻', color: '#6E82B5' },
  { name: 'Healthcare', icon: '+', color: '#4D9B91' },
  { name: 'Other', icon: '•', color: '#82908A' },
];

export const INCOME_SOURCES = ['Salary', 'Self-employed', 'Business', 'Pension', 'Benefits', 'Other'];
export const PAY_FREQUENCIES = ['Weekly', 'Every two weeks', 'Twice a month', 'Monthly', 'Annually'];
export const WORK_OPTIONS = ['Employed', 'Self-employed', 'Student', 'Between roles'];
export const AGE_RANGES = ['Under 18', '18–24', '25–34', '35–44', '45–54', '55–64', '65+'];
export const GOAL_OPTIONS = ['Build savings', 'Manage spending', 'Reduce debt', 'Big purchase', 'Financial wellness', 'Retirement', 'Investing'];
export const CHALLENGE_OPTIONS = [
  'I can’t save consistently',
  'I spend more than I planned',
  'I don’t know how to split my income',
  'Too many payments at once',
  'I want a person to talk things through with',
];

export const blankProfile = (name = '') => ({
  name,
  ageRange: '',
  employment: '',
  occupation: '',
  monthlyIncome: 0,
  additionalMonthlyIncome: 0,
  additionalIncomeSource: '',
  incomeSource: '',
  payFrequency: 'Monthly',
  expenses: Object.fromEntries(EXPENSE_CATEGORIES.map(({ name: category }) => [category, 0])),
  currentSavings: 0,
  debtBalance: 0,
  debtRepayment: 0,
  commitments: 0,
  goals: [],
  challenges: [],
  profileComplete: false,
});

export function formatMoney(amount, currency = 'INR') {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency, maximumFractionDigits: 0,
  }).format(value);
}

export function monthKey(date = new Date()) {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;
}

export function normalizeMonthly(amount, frequency) {
  const value = Math.max(0, Number(amount) || 0);
  const factor = {
    Weekly: 52 / 12,
    'Every two weeks': 26 / 12,
    'Twice a month': 2,
    Monthly: 1,
    Annually: 1 / 12,
  }[frequency] || 1;
  return Math.round(value * factor);
}

export function makePlannedTransactions(profile) {
  const date = new Date().toISOString().slice(0, 10);
  const entries = [];
  if (profile.monthlyIncome > 0) entries.push({
    id: `plan-income-${Date.now()}`, date, description: `${profile.incomeSource || 'Primary'} income estimate`,
    category: profile.incomeSource || 'Income', amount: Number(profile.monthlyIncome), direction: 'in', source: 'plan', isEstimate: true,
  });
  if (profile.additionalMonthlyIncome > 0) entries.push({
    id: `plan-extra-${Date.now()}`, date, description: `${profile.additionalIncomeSource || 'Additional'} income estimate`,
    category: profile.additionalIncomeSource || 'Other income', amount: Number(profile.additionalMonthlyIncome), direction: 'in', source: 'plan', isEstimate: true,
  });
  for (const { name } of EXPENSE_CATEGORIES) {
    const amount = Number(profile.expenses?.[name]) || 0;
    if (amount > 0) entries.push({
      id: `plan-${name}-${Date.now()}`, date, description: `${name} monthly estimate`,
      category: name, amount, direction: 'out', source: 'plan', isEstimate: true,
    });
  }
  if (Number(profile.debtRepayment) > 0) entries.push({
    id: `plan-debt-${Date.now()}`, date, description: 'Debt repayment estimate',
    category: 'Debt payment', amount: Number(profile.debtRepayment), direction: 'out', source: 'plan', isEstimate: true,
  });
  if (Number(profile.commitments) > 0) entries.push({
    id: `plan-commitment-${Date.now()}`, date, description: 'Other commitments estimate',
    category: 'Commitments', amount: Number(profile.commitments), direction: 'out', source: 'plan', isEstimate: true,
  });
  return entries;
}

export function currentMonthTransactions(transactions, date = new Date()) {
  const key = monthKey(date);
  return (transactions || []).filter(item => monthKey(item.date) === key);
}

export function computeSummary(profile, transactions, monthlyBudget = 0, date = new Date()) {
  const items = currentMonthTransactions(transactions, date);
  const recorded = items.filter(item => !item.isEstimate);
  const estimates = items.filter(item => item.isEstimate);
  const add = (list, direction) => list.filter(item => item.direction === direction).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const plannedIncome = Number(profile.monthlyIncome || 0) + Number(profile.additionalMonthlyIncome || 0);
  const availableIncome = recorded.some(item => item.direction === 'in') ? add(recorded, 'in') : add(estimates, 'in') || plannedIncome;
  const categoryTotals = Object.fromEntries(EXPENSE_CATEGORIES.map(({ name }) => {
    const actual = recorded.filter(item => item.direction === 'out' && item.category === name);
    const estimated = estimates.filter(item => item.direction === 'out' && item.category === name);
    const total = (actual.length ? actual : estimated).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return [name, total || (!items.length ? Number(profile.expenses?.[name]) || 0 : 0)];
  }));
  const extraEstimated = estimates.filter(item => item.direction === 'out' && !EXPENSE_CATEGORIES.some(category => category.name === item.category))
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const estimatedBase = !estimates.length && !recorded.length
    ? Number(profile.debtRepayment || 0) + Number(profile.commitments || 0) : extraEstimated;
  const recordedOutsideCategories = recorded.filter(item => item.direction === 'out' && !EXPENSE_CATEGORIES.some(category => category.name === item.category))
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalSpent = Object.values(categoryTotals).reduce((sum, amount) => sum + amount, estimatedBase)
    + recordedOutsideCategories;
  const budget = Number(monthlyBudget) || totalSpent;
  return {
    income: availableIncome,
    spent: totalSpent,
    available: availableIncome - totalSpent,
    budget,
    budgetLeft: Math.max(0, budget - totalSpent),
    categoryTotals,
    transactions: items,
    hasRecordedTransactions: recorded.length > 0,
    isEstimate: estimates.length > 0 || recorded.length === 0,
  };
}

const CATEGORY_ALIASES = [
  ['Housing', ['housing', 'rent', 'home']],
  ['Groceries', ['groceries', 'grocery', 'food']],
  ['Transport', ['transport', 'travel', 'commute', 'fuel']],
  ['Utilities', ['utilities', 'utility', 'electricity', 'water bill']],
  ['Shopping', ['shopping', 'shop', 'amazon']],
  ['Entertainment', ['entertainment', 'movie', 'streaming']],
  ['Subscriptions', ['subscription', 'subscriptions', 'recurring']],
  ['Healthcare', ['healthcare', 'medical', 'medicine', 'doctor']],
  ['Other', ['other spending', 'miscellaneous']],
];

export function answerFinancialQuestion(question, profile, transactions, budget, goalProgress = []) {
  const text = String(question || '').trim().toLowerCase();
  const summary = computeSummary(profile, transactions, budget);
  const category = CATEGORY_ALIASES.find(([, aliases]) => aliases.some(alias => text.includes(alias)))?.[0];
  const categoryAmount = name => summary.categoryTotals[name] || 0;
  const largest = Object.entries(summary.categoryTotals).sort((a, b) => b[1] - a[1]).find(([, amount]) => amount > 0);
  const currency = amount => formatMoney(amount);

  if (!text) return { text: 'What would you like to understand about your money?', topic: 'clarify' };
  if (/more than.*earn|spend(?:ing)? .*more.*earn|spent.*more.*earn|expenses?.*income/.test(text)) {
    if (summary.spent > summary.income) return { text: `Your recorded expenses are ${currency(summary.spent - summary.income)} above recorded income this month. I’m using the transactions and estimates saved in your profile.`, topic: 'income-vs-spending' };
    return { text: `Your recorded monthly income is ${currency(summary.income)} and spending is ${currency(summary.spent)}. Spending is ${currency(summary.income - summary.spent)} below income so far.`, topic: 'income-vs-spending' };
  }
  if (/debt|loan|repayment|commitment/.test(text)) {
    if (!profile.debtBalance && !profile.debtRepayment && !profile.commitments) return { text: 'I don’t have debt or commitment amounts in your profile yet. Add them in your financial setup and I can include them.', topic: 'commitments' };
    return { text: `Your profile lists ${currency(profile.debtBalance)} in debt, ${currency(profile.debtRepayment)} in monthly repayments, and ${currency(profile.commitments)} in other commitments.`, topic: 'commitments' };
  }
  if (/subscription|recurring/.test(text)) return { text: `Your recorded subscription total is ${currency(categoryAmount('Subscriptions'))} this month. This only reflects items saved in Nemo.`, topic: 'subscriptions' };
  if (/income|salary|paycheck|earn/.test(text) && !/spend/.test(text)) return { text: `Your recorded monthly income is ${currency(summary.income)}. Your primary source is ${profile.incomeSource || 'not set yet'}.`, topic: 'income' };
  if (/afford|can i buy|can i spend|safe to spend/.test(text)) {
    const amountMatch = text.match(/(?:₹|rs\.?\s*)?\s*(\d[\d,]*(?:\.\d+)?)\s*(lakh|lakhs|thousand|k)?/i);
    if (!amountMatch) return { text: `You have ${currency(summary.available)} after recorded expenses and ${currency(summary.budgetLeft)} left in your monthly budget. What amount are you considering?`, topic: 'affordability' };
    const amount = Math.round(Number(amountMatch[1].replace(/,/g, '')) * (/lakh/i.test(amountMatch[2] || '') ? 100000 : /thousand|^k$/i.test(amountMatch[2] || '') ? 1000 : 1));
    return { text: amount <= Math.min(summary.available, summary.budgetLeft)
      ? `Based on the figures recorded here, ${currency(amount)} fits both your available balance and budget. You’d have ${currency(summary.available - amount)} available and ${currency(summary.budgetLeft - amount)} left in the budget.`
      : `${currency(amount)} is above the amount left in your budget or available balance. Your current lower limit is ${currency(Math.max(0, Math.min(summary.available, summary.budgetLeft)))}. Check upcoming bills before deciding.`, topic: 'affordability' };
  }
  if (category && /spent|spend|expense|cost|much|paid|pay|budget/.test(text)) return { text: `Your recorded ${category.toLowerCase()} spending is ${currency(categoryAmount(category))} this month.`, topic: category };
  if (/budget|limit|overspend/.test(text)) return { text: `You’ve recorded ${currency(summary.spent)} in expenses against a ${currency(summary.budget)} monthly budget, leaving ${currency(summary.budgetLeft)}.`, topic: 'budget' };
  if (/left|available|balance|money remain/.test(text)) return { text: `You have ${currency(summary.available)} after recorded income and expenses, with ${currency(summary.budgetLeft)} left in the budget. These are estimates if some entries are missing.`, topic: 'balance' };
  if (/largest|biggest|most|where.*(spend|money|go|expense)/.test(text)) return largest
    ? { text: `${largest[0]} is your largest recorded expense at ${currency(largest[1])}. Ask about a category by name for its total.`, topic: 'largest-expense' }
    : { text: 'I need a few expense entries before I can compare categories. Add an expense or a statement to get started.', topic: 'largest-expense' };
  if (/reduce|cut|trim|save on/.test(text)) return largest
    ? { text: `${largest[0]} is currently your largest recorded category at ${currency(largest[1])}. Reviewing a flexible cost there may help; I can’t see bills you haven’t entered.`, topic: 'reduce-spending' }
    : { text: 'Add a few expenses first and I’ll identify the largest recorded category to review.', topic: 'reduce-spending' };
  if (/save|goal|savings/.test(text)) {
    const goal = goalProgress[0];
    return { text: goal
      ? `Your goal is “${goal.name}”. You’ve saved ${currency(goal.saved)} of ${currency(goal.target)} so far. Based on recorded figures, consider a manageable monthly amount after bills.`
      : `Your current savings are ${currency(profile.currentSavings)}. Add a goal in Plan and I’ll track progress with you.`, topic: 'savings' };
  }
  if (/expense|spending|transactions?/.test(text)) return { text: `You have ${summary.transactions.filter(item => item.direction === 'out').length} expense entries recorded this month, totaling ${currency(summary.spent)}.`, topic: 'spending' };
  return { text: `I can help with your recorded income, expenses, budget, savings, goals, subscriptions, affordability, and commitments. Which amount or category should we look at?`, topic: 'clarify' };
}
