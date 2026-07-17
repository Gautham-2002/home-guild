# ============================================================
# Infrastructure Outputs
# PE2 and PE3 reference these to fill their .env files.
# Run: terraform output -json
# ============================================================

output "rds_endpoint" {
  description = "RDS PostgreSQL endpoint"
  value       = aws_db_instance.postgres.endpoint
  sensitive   = true
}

output "redis_endpoint" {
  description = "ElastiCache Redis endpoint"
  value       = aws_elasticache_cluster.redis.cache_nodes[0].address
  sensitive   = true
}

output "s3_media_bucket" {
  description = "S3 bucket name for media uploads"
  value       = aws_s3_bucket.media.bucket
}

output "api_url" {
  description = "Public API URL"
  value       = "https://${var.domain_name}"
}

output "ecr_registry" {
  description = "ECR repository URL (used in CI/CD to push images)"
  value       = aws_ecr_repository.api.repository_url
}

output "ec2_public_ip" {
  description = "EC2 instance public IP (for SSH/bastion)"
  value       = aws_eip.api.public_ip
}
