#!/usr/bin/env bash
# Sets which bank hostnames the relay may call, then restarts it.
#   ./set-allowed-hosts.sh pg.icici.example,status.icici.example
# Exact hostnames only, comma separated, no scheme or path.
set -euo pipefail
[ $# -eq 1 ] || { echo "usage: $0 host1,host2"; exit 1; }
HOSTS="$1"
case "$HOSTS" in *[!a-zA-Z0-9.,-]*) echo "hostnames only (letters, digits, dot, dash, comma)"; exit 1;; esac
export AWS_DEFAULT_REGION="${AWS_REGION:-ap-south-1}" AWS_PAGER=""

aws ssm put-parameter --name /aarohan/relay/allowed-hosts --type String --overwrite --value "$HOSTS" >/dev/null
IID=$(aws ec2 describe-instances --filters "Name=tag:Name,Values=aarohan-relay" "Name=instance-state-name,Values=running" \
  --query 'Reservations[0].Instances[0].InstanceId' --output text)
[ "$IID" != "None" ] || { echo "no running relay instance"; exit 1; }
aws ssm send-command --instance-ids "$IID" --document-name AWS-RunShellScript \
  --parameters 'commands=["systemctl restart aarohan-relay"]' --query Command.CommandId --output text
echo "allowlist set to: $HOSTS (relay restarting)"
