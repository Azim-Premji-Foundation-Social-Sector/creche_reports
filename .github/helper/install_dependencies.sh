#!/bin/bash
set -e

echo "Setting Up System Dependencies..."

# Redis comes from Ubuntu's own archive: packages.redis.io's signing key
# started answering 403, which failed this step before any test ran.
sudo apt update
sudo apt install libcups2-dev redis mariadb-client

install_wkhtmltopdf() {
  wget -q https://github.com/wkhtmltopdf/packaging/releases/download/0.12.6-1/wkhtmltox_0.12.6-1.focal_amd64.deb
  sudo apt install ./wkhtmltox_0.12.6-1.focal_amd64.deb
}
install_wkhtmltopdf &
