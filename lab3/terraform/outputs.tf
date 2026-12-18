output "api_url" {
  value = aws_apigatewayv2_api.main.api_endpoint
}

output "ingest_url" {
  value = "${aws_apigatewayv2_api.main.api_endpoint}/measurements"
}

output "queue_url" {
  value = aws_sqs_queue.measurements.url
}

output "dlq_url" {
  value = aws_sqs_queue.dlq.url
}
