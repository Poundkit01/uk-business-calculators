# Contributing

Thanks for helping improve UK Business Calculators. Contributions that make the formulas clearer, expand well-supported test coverage, improve documentation, or strengthen project maintenance are welcome.

## Local setup

Clone the repository:

```sh
git clone https://github.com/Poundkit01/uk-business-calculators.git
cd uk-business-calculators
```

Install dependencies:

```sh
npm install
```

## Run the checks

Run the unit tests and TypeScript build before submitting a change:

```sh
npm test
npm run build
```

New or changed calculation behavior should include focused unit tests with realistic inputs and expected results. Explain the underlying formula and any rounding decision in the pull request.

## Submit an improvement

1. Create a focused branch from `main`.
2. Make the smallest change that solves the problem.
3. Add or update tests and documentation where appropriate.
4. Run `npm test` and `npm run build`.
5. Commit with a clear, concise message.
6. Push your branch and open a pull request against `main`.

In the pull request, describe what changed, why it is useful, and how you verified it. Keep unrelated changes in separate pull requests so each contribution is easy to review.

For security-sensitive reports, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
