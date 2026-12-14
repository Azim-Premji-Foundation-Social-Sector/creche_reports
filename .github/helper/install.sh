#!/bin/bash
set -e
cd ~ || exit

echo "Setting Up Bench..."

pip install frappe-bench
bench -v init frappe-bench --skip-assets --python "$(which python)" \
  --frappe-branch "${FRAPPE_BRANCH:-version-16}"
cd ./frappe-bench || exit

bench -v setup requirements

echo "Setting Up Creche Reports App..."
bench get-app creche_reports "${GITHUB_WORKSPACE}"

echo "Setting Up Sites & Database..."

# Newer mariadb clients insist on TLS, which the CI service container does not offer.
MARIADB=(mariadb --host 127.0.0.1 --port 3306 -u root -p123 --skip-ssl)

mkdir ~/frappe-bench/sites/creche.test
cp "${GITHUB_WORKSPACE}/.github/helper/site_config.json" ~/frappe-bench/sites/creche.test/site_config.json

"${MARIADB[@]}" -e "SET GLOBAL character_set_server = 'utf8mb4'";
"${MARIADB[@]}" -e "SET GLOBAL collation_server = 'utf8mb4_unicode_ci'";

"${MARIADB[@]}" -e "CREATE DATABASE test_creche_reports";
"${MARIADB[@]}" -e "CREATE USER 'test_creche_reports'@'localhost' IDENTIFIED BY 'test_creche_reports'";
"${MARIADB[@]}" -e "GRANT ALL PRIVILEGES ON \`test_creche_reports\`.* TO 'test_creche_reports'@'localhost'";
"${MARIADB[@]}" -e "FLUSH PRIVILEGES";

echo "Setting Up Procfile..."

sed -i 's/^watch:/# watch:/g' Procfile
sed -i 's/^schedule:/# schedule:/g' Procfile

echo "Starting Bench..."

bench start &> bench_start.log &

CI=Yes bench build &
build_pid=$!

bench --site creche.test reinstall --yes
bench --site creche.test install-app creche_reports

# wait till assets are built successfully
wait $build_pid
