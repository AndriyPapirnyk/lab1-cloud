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

variable "github_repo" {
  type    = string
  default = "AndriyPapirnyk/lab1-cloud"
}
