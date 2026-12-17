variable "region" {
  type    = string
  default = "eu-central-1"
}

variable "project" {
  type    = string
  default = "blog"
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "image_tag" {
  type = string
}

variable "github_subject" {
  type    = string
  default = "AndriyPapirnyk@105712915/lab1-cloud@1491921524"
}

variable "cache_enabled" {
  type    = bool
  default = false
}

variable "alert_email" {
  type = string
}
