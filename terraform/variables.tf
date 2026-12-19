variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "environment" {
  type    = string
  default = "dev"
}

variable "project_name" {
  type    = string
  default = "sledge-api"
}

variable "container_image" {
  type        = string
  description = "ECR image URI with tag. Placeholder is fine for plan."
  default     = "123456789012.dkr.ecr.us-east-1.amazonaws.com/sledge-api:latest"
}

variable "github_repository" {
  type        = string
  description = "GitHub owner/repo allowed to assume the deploy role through OIDC."
  default     = "Adeel450/sledge-devops-task"
}

variable "alarm_email" {
  type        = string
  description = "Optional email for alarm notifications. Empty disables subscription."
  default     = ""
}

variable "aws_account_id" {
  type        = string
  description = "AWS account ID used in bucket naming. Placeholder is fine for plan."
  default     = "123456789012"
}

variable "availability_zones" {
  type    = list(string)
  default = ["us-east-1a", "us-east-1b"]
}
