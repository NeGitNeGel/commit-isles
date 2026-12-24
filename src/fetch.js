// Reads public contribution counts. Uses the official GitHub API only.

const QUERY = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}';

export function checkUser(user) {
  if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(user ?? '')) throw new Error(`"${user ?? ''}" is not a valid GitHub username`);
  return user;
}

export async function fetchDays(user, { token, fetch = globalThis.fetch } = {}) {
  checkUser(user);
  if (!token) throw new Error('A GitHub token is needed to read contributions. Set GITHUB_TOKEN, or sign in with the GitHub CLI: gh auth login');
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'commit-isles' },
    body: JSON.stringify({ query: QUERY, variables: { login: user } }),
  });
  if (!response.ok) throw new Error(`GitHub API answered ${response.status}`);
  const { data, errors } = await response.json();
  if (!data?.user) throw new Error(errors?.[0]?.message ?? `GitHub user "${user}" was not found`);
  return data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .map((day) => ({ date: day.date, count: day.contributionCount }));
}
