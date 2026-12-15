### Creche Finance Reports

Custom reporting app for tracking allocated budgets and utilized amounts in creche finance management, with insights into expenses, balances, and financial performance.

### Installation

You can install this app using the [bench](https://github.com/frappe/bench) CLI:

```bash
cd $PATH_TO_YOUR_BENCH
bench get-app $URL_OF_THIS_REPO --branch develop
bench install-app creche_reports
bench migrate
```

Always run `bench migrate` after installing or pulling an update - several
one-time setup steps (sidebar/search defaults) only run as part of migrate,
not install-app alone.

### AI / MCP access

The previous built-in chat assistant was removed. For AI access to this
app's data, install the third-party
[Frappe Assistant Core](https://github.com/buildswithpaul/Frappe_Assistant_Core)
app (MCP server for Frappe v15/v16), which works through standard Frappe
permissions:

```bash
bench get-app https://github.com/buildswithpaul/Frappe_Assistant_Core
bench --site <site> install-app frappe_assistant_core
bench --site <site> migrate
```

`bench migrate` also runs `patches/remove_ai_assistant.py`, which drops the
old AI Data Policy / AI Guide doctypes and the stored API key.

### Contributing

This app uses `pre-commit` for code formatting and linting. Please [install pre-commit](https://pre-commit.com/#installation) and enable it for this repository:

```bash
cd apps/creche_reports
pre-commit install
```

Pre-commit is configured to use the following tools for checking and formatting your code:

- ruff
- eslint
- prettier
- pyupgrade
### CI

This app can use GitHub Actions for CI. The following workflows are configured:

- CI: Installs this app and runs unit tests on every push to `develop` branch.
- Linters: Runs [Frappe Semgrep Rules](https://github.com/frappe/semgrep-rules) and [pip-audit](https://pypi.org/project/pip-audit/) on every pull request.


### License

mit
