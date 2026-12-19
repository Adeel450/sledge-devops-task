# Short write up

I chose ECS Fargate behind an ALB because it is a clean production shape for a small Express API: private tasks, health checks, rolling deploys, CloudWatch logs and IAM task roles. The files bucket is private with Block Public Access on, and the API only issues 300 second presigned GET URLs. Secrets live in Secrets Manager and are loaded at startup, with the value set outside Terraform.

IAM is split into app, ECS execution and deploy roles. Each role is scoped to the specific bucket, secret, ECR repository, log group and ECS service. The only wildcard resources are for AWS actions that do not support resource level permissions, and they are commented in code. GitHub Actions runs tests, npm audit at high severity, Gitleaks secret scan and Terraform fmt/validate before deploy. Deploy assumes an AWS role through GitHub OIDC from the main branch only, so no long lived AWS keys are stored in GitHub.

Known gaps: HTTP only, one NAT gateway, one ECS task, local Terraform state, no auth before presigned URL issuance, and deploy does not yet register a pinned task definition revision with automatic rollback. Those are the first production hardening steps I would take next.
