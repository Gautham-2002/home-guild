variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-south-1"
}

variable "environment" {
  description = "Environment name (staging, production)"
  type        = string
  default     = "staging"
}

variable "app_name" {
  description = "Application name"
  type        = string
  default     = "kaamwala"
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"  # Upgrade to db.t3.small for production
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "kaamwala"
}

variable "db_username" {
  description = "PostgreSQL master username"
  type        = string
  default     = "kaamwala_user"
  sensitive   = true
}

variable "redis_node_type" {
  description = "ElastiCache Redis node type"
  type        = string
  default     = "cache.t3.micro"
}

variable "ec2_instance_type" {
  description = "EC2 instance type for the API server"
  type        = string
  default     = "t3.small"
}

variable "ec2_key_name" {
  description = "EC2 key pair name for SSH access"
  type        = string
  default     = "kaamwala-staging"
}

variable "domain_name" {
  description = "Domain for the API (used for ACM certificate)"
  type        = string
  default     = "api.kaamwala.in"
}
