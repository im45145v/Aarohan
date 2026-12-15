# Runs once, as root, on the relay instance's first boot (EC2 user-data).
# aws-launch.sh prepends: REGION, EIP, DOMAIN (may be empty), RELAY_TGZ_B64.
set -euxo pipefail
exec > >(tee -a /var/log/aarohan-bootstrap.log) 2>&1
export DEBIAN_FRONTEND=noninteractive

apt-get update -y
apt-get install -y curl gpg unzip ca-certificates apt-transport-https

# --- Node 22 ---
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

# --- AWS CLI v2 (reads the config from SSM Parameter Store) ---
ARCH=$(uname -m)
curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-${ARCH}.zip" -o /tmp/awscliv2.zip
unzip -q /tmp/awscliv2.zip -d /tmp && /tmp/aws/install

# --- Caddy (HTTPS in front of the relay) ---
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt \
  | sed 's#^deb #deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] #' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update -y
apt-get install -y caddy

# --- Relay code ---
id relay >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin relay
mkdir -p /opt/aarohan-relay
echo "$RELAY_TGZ_B64" | base64 -d | tar -xz -C /opt/aarohan-relay
chown -R root:root /opt/aarohan-relay

# --- Config comes from SSM on every start, so changing the allowlist needs only a restart ---
cat > /usr/local/bin/relay-refresh-config <<EOF
#!/bin/bash
set -euo pipefail
R=$REGION
secret=\$(aws ssm get-parameter --region \$R --name /aarohan/relay/hmac-secret --with-decryption --query Parameter.Value --output text)
hosts=\$(aws ssm get-parameter --region \$R --name /aarohan/relay/allowed-hosts --query Parameter.Value --output text)
umask 077
printf 'RELAY_HMAC_SECRET=%s\nRELAY_ALLOWED_HOSTS=%s\n' "\$secret" "\$hosts" > /etc/aarohan-relay.env
EOF
chmod 700 /usr/local/bin/relay-refresh-config

cat > /etc/systemd/system/aarohan-relay.service <<'EOF'
[Unit]
Description=Aarohan static-IP relay
After=network-online.target
Wants=network-online.target

[Service]
User=relay
Group=relay
Environment=PORT=8080 HOST=127.0.0.1
EnvironmentFile=/etc/aarohan-relay.env
ExecStartPre=+/usr/local/bin/relay-refresh-config
ExecStart=/usr/bin/node /opt/aarohan-relay/server.mjs
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true

[Install]
WantedBy=multi-user.target
EOF

# --- Caddy: only /forward and /healthz are exposed ---
if [ -n "${DOMAIN:-}" ]; then SITE="$DOMAIN"; TLS=""; else SITE="https://$EIP"; TLS="tls internal"; fi
cat > /etc/caddy/Caddyfile <<EOF
$SITE {
  $TLS
  @relay path /forward /healthz
  handle @relay {
    reverse_proxy 127.0.0.1:8080
  }
  handle {
    respond 404
  }
}
EOF

systemctl daemon-reload
systemctl enable --now aarohan-relay
systemctl restart caddy

# --- IP mode: publish Caddy's root CA so the Function can pin it ---
if [ -z "${DOMAIN:-}" ]; then
  for _ in $(seq 1 30); do
    curl -sk --resolve "$EIP:443:127.0.0.1" "https://$EIP/healthz" >/dev/null 2>&1 && break
    sleep 2
  done
  CA=/var/lib/caddy/.local/share/caddy/pki/authorities/local/root.crt
  aws ssm put-parameter --region "$REGION" --name /aarohan/relay/ca-cert --type String --overwrite --value "file://$CA"
fi
echo "bootstrap done"
