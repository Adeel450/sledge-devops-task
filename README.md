# Sledge DevOps take home task

Infrastructure as code for a small Node.js Express API on AWS, using Terraform and ECS Fargate.

## Architecture

![AWS architecture diagram](docs/architecture.svg)

Editable source: [docs/architecture.svg](docs/architecture.svg)

- Application Load Balancer in public subnets, HTTP listener, health check on `/health`.
- ECS Fargate service in private subnets, one task, 0.25 vCPU and 512 MB memory.
- ECR repository with immutable tags and scan on push.
- Private S3 bucket for files. Block Public Access is fully on, versioning and AES256 encryption are enabled. The API returns short lived presigned GET URLs, valid for 300 seconds.
- AWS Secrets Manager secret for app configuration. The secret value is set outside Terraform, and the app loads it at startup. No env files and no secret values in the repo.
- CloudWatch Logs for the container, 14 day retention.
- CloudWatch alarm on ALB `HTTPCode_Target_5XX_Count`, sum over 60 seconds, threshold above 5 for 2 evaluation periods, notifications through SNS.
- GitHub Actions CI runs tests, dependency scan, secret scan and Terraform checks before deploy. Deploy uses GitHub OIDC to assume a scoped AWS role, so there are no long lived AWS keys in GitHub.

## IAM design

Three separate roles:

1. App task role: `s3:GetObject` only on objects in the files bucket, and `secretsmanager:GetSecretValue` only on the app secret.
2. ECS execution role: pull only the app ECR image and write only the app log group.
3. Deploy role: push only the app ECR image, update only the ECS service, register task definitions, and pass only the app and execution roles to ECS tasks. It can only be assumed from the configured GitHub repository main branch through OIDC.

No AdministratorAccess is used. Wildcard resources appear only where AWS requires them: `ecr:GetAuthorizationToken` and `ecs:RegisterTaskDefinition` do not support specific resource ARNs. Object and log stream suffixes are scoped to the one bucket and one log group.

## Run locally

```bash
npm ci
npm test
npm start
curl http://localhost:3000/health
```

Without AWS configuration, `/health` works and the presigned URL endpoint returns 503, which keeps local checks simple.

## Terraform plan with placeholder values

No real deploy is required for the task. To reproduce validation and a plan:

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform fmt -check -recursive
terraform validate
terraform plan
```

The committed plan output in `docs/terraform-plan.txt` was produced with placeholder values and no real account ID or credentials. For a real apply, use real AWS credentials and replace the placeholder account ID, image and repository values. Replace `container_image`, `github_repository` and optionally `alarm_email` before a real apply.

After apply, set the secret value outside Terraform:

```bash
aws secretsmanager put-secret-value   --secret-id <app_secret_arn output>   --secret-string '{"example":"replace-me"}'
```

Then set GitHub repository variables `AWS_DEPLOY_ROLE_ARN`, `AWS_REGION`, `ECR_REPOSITORY`, `ECS_CLUSTER` and `ECS_SERVICE` from Terraform outputs and names.

## API

- `GET /health` returns `{"status":"ok"}`.
- `GET /files/:key/presigned-url` returns a presigned S3 GET URL valid for 300 seconds.

## Design choices

- ECS Fargate was picked over Lambda because the brief is a small Express API and Fargate keeps the container model simple, with private networking and ALB health checks. Lambda would be cheaper at very low traffic, but API Gateway, cold starts and packaging would add different tradeoffs.
- One NAT gateway keeps cost down for a demo. Production should use one NAT gateway per AZ, or VPC endpoints for ECR, S3, Secrets Manager and CloudWatch Logs to reduce NAT traffic.
- HTTP only is used to keep the task small. Production needs ACM certificate, HTTPS listener, HTTP redirect and a custom domain.
- Desired count is 1 for cost. Production should run at least 2 tasks across AZs with autoscaling.
- Terraform state is local in this task. Production should use S3 backend with DynamoDB locking or Terraform Cloud, with separate state per environment.

## Known gaps

- No HTTPS, WAF, custom domain or rate limiting.
- No database, migrations or background jobs, because the brief did not ask for them.
- No auth on the presigned URL endpoint. A real product must authenticate and authorize the caller before issuing a URL for a key.
- Alarm threshold is a starting point and should be tuned with real traffic.
- Deploy job forces a new ECS deployment. A fuller pipeline would register a new task definition revision with the exact image digest and wait for service stability with rollback on failure.
- Cost estimate: ALB plus one NAT gateway are the fixed cost drivers, roughly tens of dollars per month before traffic. Fargate task, S3, Secrets Manager, ECR and CloudWatch are small at demo scale. Removing NAT through VPC endpoints or moving to Lambda would cut fixed cost, with the tradeoffs above.
