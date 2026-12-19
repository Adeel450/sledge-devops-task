output "alb_dns_name" {
  value = aws_lb.app.dns_name
}

output "files_bucket" {
  value = aws_s3_bucket.files.bucket
}

output "ecr_repository_url" {
  value = aws_ecr_repository.app.repository_url
}

output "deploy_role_arn" {
  value = aws_iam_role.deploy.arn
}

output "app_secret_arn" {
  value = aws_secretsmanager_secret.app.arn
}
