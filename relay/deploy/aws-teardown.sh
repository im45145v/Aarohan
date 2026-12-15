#!/usr/bin/env bash
# Deletes everything aws-launch.sh created. Releasing the Elastic IP means ICICI's
# whitelisted address is gone for good, so only do this after the fest.
set -euo pipefail
export AWS_DEFAULT_REGION="${AWS_REGION:-ap-south-1}" AWS_PAGER=""
NAME=aarohan-relay
echo "Identity: $(aws sts get-caller-identity --query Arn --output text)"
read -r -p "Delete the relay instance, Elastic IP, security group, IAM role and SSM params? (type 'delete') " ans
[ "$ans" = "delete" ] || { echo "aborted"; exit 1; }

IIDS=$(aws ec2 describe-instances --filters "Name=tag:Name,Values=$NAME" "Name=instance-state-name,Values=pending,running,stopped,stopping" \
  --query 'Reservations[].Instances[].InstanceId' --output text)
if [ -n "$IIDS" ]; then
  aws ec2 terminate-instances --instance-ids $IIDS >/dev/null
  aws ec2 wait instance-terminated --instance-ids $IIDS
fi
for A in $(aws ec2 describe-addresses --filters "Name=tag:Name,Values=$NAME" --query 'Addresses[].AllocationId' --output text); do
  aws ec2 release-address --allocation-id "$A"
done
SG=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$NAME" --query 'SecurityGroups[0].GroupId' --output text)
[ "$SG" = "None" ] || aws ec2 delete-security-group --group-id "$SG"
aws iam remove-role-from-instance-profile --instance-profile-name "$NAME" --role-name "$NAME" 2>/dev/null || true
aws iam delete-instance-profile --instance-profile-name "$NAME" 2>/dev/null || true
aws iam detach-role-policy --role-name "$NAME" --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore 2>/dev/null || true
aws iam delete-role-policy --role-name "$NAME" --policy-name relay-config 2>/dev/null || true
aws iam delete-role --role-name "$NAME" 2>/dev/null || true
for P in hmac-secret allowed-hosts ca-cert; do aws ssm delete-parameter --name "/aarohan/relay/$P" 2>/dev/null || true; done
echo "done"
