# pwa-sample
[![Build Status](https://dev.azure.com/luttibcoelho/pwa-sample/_apis/build/status/lutticoelho.pwa-sample?branchName=master)](https://dev.azure.com/luttibcoelho/pwa-sample/_build/latest?definitionId=1&branchName=master)

An example of features that can be used on Progressive Web Apps.

## Pull request checks

Open the **PR tests and coverage** run summary in GitHub Actions for a PR targeting `master`.
The [workflow](.github/workflows/pr-tests.yml) runs the app’s unit tests on the base
commit and the proposed merge, then compares line coverage in percentage points.
Coverage is informational. A decrease never fails a check.

See the [report guide](.github/ci/README.md) and [roadmap](ROADMAP.md) for details and upcoming work.
