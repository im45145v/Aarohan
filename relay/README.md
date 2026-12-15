# Static-IP relay

ICICI whitelists one IP for server-to-server calls. Appwrite Functions and
Render have no dedicated outbound IP, so those calls go through this relay,
which runs on an EC2 instance with an Elastic IP.

```
Appwrite Function ──(HTTPS + HMAC)──▶ relay (Elastic IP) ──▶ ICICI API
ICICI redirect / callback ───────────▶ Appwrite Function (direct, no relay)
```

- The relay holds **no bank keys** and stores nothing. ICICI keys stay in the
  Function's env. The relay only knows its HMAC secret.
- It forwards only to hostnames in `RELAY_ALLOWED_HOSTS` (exact match, https,
  port 443, no redirects). With an empty list it forwards nothing.
- Every request is signed (`HMAC-SHA256(secret, timestamp.nonce.body)`), must be
  within 5 minutes and cannot be replayed.
- Only `/forward` and `/healthz` are reachable from the internet. SSH is closed;
  use SSM Session Manager.

`server.mjs` has no dependencies. Tests: `npm test` (see `tests/relay.test.ts`).
The Function side is `functions/_shared/relay-client.ts`:

```ts
import { callViaRelay } from "../../_shared/relay-client";
const res = await callViaRelay({ url: "https://<icici-host>/<path>", method: "POST", headers, body });
```

## Deploy (from your own terminal, signed in with `aws login`)

```bash
# optional: DOMAIN=relay.yourdomain.com
./relay/deploy/aws-launch.sh
```

It prints the **Elastic IP**. That is the address to give ICICI (same IP for UAT
and production). It creates the SSM parameters, IAM role, security group, Elastic
IP and a `t4g.micro` in `ap-south-1` (about $6-8/month).

- **With `DOMAIN`**: create the DNS A record it prints; Caddy then gets a Let's
  Encrypt certificate itself.
- **Without `DOMAIN`**: the relay serves a self-signed certificate on the IP, and
  the Function must pin it (`RELAY_CA_CERT`, below).

## Wire the Appwrite Functions

Set these on each Function that calls the bank (never in Render, never `NEXT_PUBLIC_`):

| Var                 | Value                                                                       |
| ------------------- | --------------------------------------------------------------------------- |
| `RELAY_URL`         | `https://<DOMAIN>` or `https://<elastic-ip>`                                |
| `RELAY_HMAC_SECRET` | the secret from SSM (command below)                                         |
| `RELAY_CA_CERT`     | IP mode only: the PEM from SSM (command below). Not needed with a `DOMAIN`. |

```bash
aws ssm get-parameter --region ap-south-1 --name /aarohan/relay/hmac-secret --with-decryption --query Parameter.Value --output text
aws ssm get-parameter --region ap-south-1 --name /aarohan/relay/ca-cert --query Parameter.Value --output text
```

Paste the output straight into the Appwrite console. Do not put it in chat or git.

## Allow the ICICI hostnames

Once ICICI gives you the API hostnames (UAT and production):

```bash
./relay/deploy/set-allowed-hosts.sh uat.icici.example,pg.icici.example
```

## Cost and teardown

About $6-8/month (instance plus the public IPv4). `./relay/deploy/aws-teardown.sh`
removes everything. It also releases the Elastic IP, so ICICI would have to
whitelist a new address. Do not run it before the fest ends.

## Troubleshooting

- Health check not passing: connect with
  `aws ssm start-session --target <instance-id>` and read
  `/var/log/aarohan-bootstrap.log`, then `journalctl -u aarohan-relay -u caddy`.
- `403 host not allowed`: the hostname is not in the allowlist yet.
- `401 stale or invalid timestamp`: clock skew over 5 minutes between the Function and the relay.
- Rotating the secret: `aws ssm put-parameter --overwrite` on `/aarohan/relay/hmac-secret`, update
  the Function env, then restart the relay with `systemctl restart aarohan-relay` over SSM.
