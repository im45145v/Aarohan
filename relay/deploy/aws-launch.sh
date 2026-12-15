#!/usr/bin/env bash
# Launches the static-IP relay on AWS. Run from your own terminal, signed in
# with the AWS CLI (`aws login`). Creates, tagged Name=aarohan-relay:
#   SSM parameters (HMAC secret, host allowlist), an IAM role/profile,
#   a security group, an Elastic IP and one EC2 instance.
# Never prints the HMAC secret. Safe to re-run: it refuses to start a second instance.
#
#   AWS_REGION=ap-south-1 INSTANCE_TYPE=t4g.micro DOMAIN=relay.example.com ./aws-launch.sh [--yes]
#
# DOMAIN is optional. Without it the relay serves HTTPS on the bare IP with a
# self-signed certificate that the Function pins (RELAY_CA_CERT).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"
REGION="${AWS_REGION:-ap-south-1}"
TYPE="${INSTANCE_TYPE:-t4g.micro}"
DOMAIN="${DOMAIN:-}"
NAME=aarohan-relay
export AWS_DEFAULT_REGION="$REGION"
export AWS_PAGER=""

command -v aws >/dev/null || { echo "aws CLI not found"; exit 1; }
for f in server.mjs package.json; do [ -f "$ROOT/$f" ] || { echo "missing $ROOT/$f"; exit 1; }; done

IDENT=$(aws sts get-caller-identity --query '[Account,Arn]' --output text)
echo "AWS identity: $IDENT"
echo "Region: $REGION   Instance type: $TYPE   Domain: ${DOMAIN:-<none, IP mode>}"
if [ "${1:-}" != "--yes" ]; then
  read -r -p "Create the relay in this account? (y/N) " ans
  [ "$ans" = "y" ] || { echo "aborted"; exit 1; }
fi

EXISTING=$(aws ec2 describe-instances \
  --filters "Name=tag:Name,Values=$NAME" "Name=instance-state-name,Values=pending,running,stopped,stopping" \
  --query 'Reservations[].Instances[].InstanceId' --output text)
if [ -n "$EXISTING" ]; then
  echo "An instance already exists: $EXISTING. Run aws-teardown.sh first if you want a fresh one."
  exit 1
fi

# --- SSM parameters ---
if ! aws ssm get-parameter --name /aarohan/relay/hmac-secret >/dev/null 2>&1; then
  aws ssm put-parameter --name /aarohan/relay/hmac-secret --type SecureString \
    --value "$(openssl rand -hex 32)" >/dev/null
  echo "created SSM parameter /aarohan/relay/hmac-secret"
fi
if ! aws ssm get-parameter --name /aarohan/relay/allowed-hosts >/dev/null 2>&1; then
  aws ssm put-parameter --name /aarohan/relay/allowed-hosts --type String --value "none.invalid" >/dev/null
  echo "created SSM parameter /aarohan/relay/allowed-hosts (forwards nothing until you set ICICI hosts)"
fi

# --- IAM role + instance profile ---
if ! aws iam get-role --role-name "$NAME" >/dev/null 2>&1; then
  aws iam create-role --role-name "$NAME" --assume-role-policy-document '{
    "Version":"2012-10-17",
    "Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name "$NAME" --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
  ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
  aws iam put-role-policy --role-name "$NAME" --policy-name relay-config --policy-document "{
    \"Version\":\"2012-10-17\",
    \"Statement\":[
      {\"Effect\":\"Allow\",\"Action\":\"ssm:GetParameter\",\"Resource\":\"arn:aws:ssm:$REGION:$ACCOUNT:parameter/aarohan/relay/*\"},
      {\"Effect\":\"Allow\",\"Action\":\"ssm:PutParameter\",\"Resource\":\"arn:aws:ssm:$REGION:$ACCOUNT:parameter/aarohan/relay/ca-cert\"},
      {\"Effect\":\"Allow\",\"Action\":\"kms:Decrypt\",\"Resource\":\"*\",\"Condition\":{\"StringEquals\":{\"kms:ViaService\":\"ssm.$REGION.amazonaws.com\"}}}]}"
  echo "created IAM role $NAME"
fi
if ! aws iam get-instance-profile --instance-profile-name "$NAME" >/dev/null 2>&1; then
  aws iam create-instance-profile --instance-profile-name "$NAME" >/dev/null
  aws iam add-role-to-instance-profile --instance-profile-name "$NAME" --role-name "$NAME"
  echo "waiting for IAM to propagate..."; sleep 15
fi

# --- Security group (default VPC): 443 in; 80 only when a domain needs the ACME challenge ---
VPC=$(aws ec2 describe-vpcs --filters Name=isDefault,Values=true --query 'Vpcs[0].VpcId' --output text)
[ "$VPC" != "None" ] || { echo "no default VPC in $REGION"; exit 1; }
SG=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$NAME" "Name=vpc-id,Values=$VPC" \
  --query 'SecurityGroups[0].GroupId' --output text)
if [ "$SG" = "None" ]; then
  SG=$(aws ec2 create-security-group --group-name "$NAME" --description "Aarohan relay: HTTPS only" \
    --vpc-id "$VPC" --query GroupId --output text)
  aws ec2 authorize-security-group-ingress --group-id "$SG" --protocol tcp --port 443 --cidr 0.0.0.0/0 >/dev/null
  [ -z "$DOMAIN" ] || aws ec2 authorize-security-group-ingress --group-id "$SG" --protocol tcp --port 80 --cidr 0.0.0.0/0 >/dev/null
  echo "created security group $SG"
fi

# --- Elastic IP ---
ALLOC=$(aws ec2 describe-addresses --filters "Name=tag:Name,Values=$NAME" --query 'Addresses[0].AllocationId' --output text)
if [ "$ALLOC" = "None" ]; then
  ALLOC=$(aws ec2 allocate-address --domain vpc \
    --tag-specifications "ResourceType=elastic-ip,Tags=[{Key=Name,Value=$NAME}]" --query AllocationId --output text)
fi
EIP=$(aws ec2 describe-addresses --allocation-ids "$ALLOC" --query 'Addresses[0].PublicIp' --output text)
echo "Elastic IP: $EIP"

# --- User-data: variables + bootstrap.sh (must stay under 16 KB) ---
UD=$(mktemp)
TGZ=$(tar -C "$ROOT" -czf - server.mjs package.json | base64 | tr -d '\n')
{
  echo '#!/bin/bash'
  echo "REGION='$REGION'"
  echo "EIP='$EIP'"
  echo "DOMAIN='$DOMAIN'"
  echo "RELAY_TGZ_B64='$TGZ'"
  cat "$HERE/bootstrap.sh"
} > "$UD"
SIZE=$(wc -c < "$UD" | tr -d ' ')
[ "$SIZE" -lt 16000 ] || { echo "user-data too large ($SIZE bytes)"; exit 1; }

AMI=$(aws ssm get-parameter --name /aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id \
  --query Parameter.Value --output text)
case "$TYPE" in *g.*) ;; *) AMI=$(aws ssm get-parameter --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id --query Parameter.Value --output text);; esac

IID=$(aws ec2 run-instances --image-id "$AMI" --instance-type "$TYPE" \
  --iam-instance-profile "Name=$NAME" --security-group-ids "$SG" \
  --user-data "file://$UD" \
  --metadata-options HttpTokens=required,HttpEndpoint=enabled \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$NAME}]" \
  --query 'Instances[0].InstanceId' --output text)
rm -f "$UD"
echo "instance $IID launching..."
aws ec2 wait instance-running --instance-ids "$IID"
aws ec2 associate-address --instance-id "$IID" --allocation-id "$ALLOC" >/dev/null

echo "waiting for the relay to answer (first boot installs packages, ~3-5 min)..."
URL="https://${DOMAIN:-$EIP}/healthz"
if [ -n "$DOMAIN" ]; then
  echo "Create a DNS A record now:  $DOMAIN -> $EIP   (the certificate cannot be issued until it resolves)"
fi
STATUS='not answering yet, see relay/README.md "Troubleshooting"'
for _ in $(seq 1 60); do
  if curl -fsk --max-time 5 "$URL" 2>/dev/null | grep -q '"ok":true'; then STATUS=PASSED; break; fi
  sleep 10
done

cat <<EOF

=============================================================
 Static IP for ICICI whitelisting:  $EIP
 Instance: $IID   Region: $REGION
 Health check: $STATUS
=============================================================
Next steps are in relay/README.md (Function env values, ICICI hosts, teardown).
EOF
