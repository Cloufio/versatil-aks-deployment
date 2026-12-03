terraform {
  required_version = ">= 1.5.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.43"
    }
  }
}

provider "azurerm" {
  features {}

  subscription_id = var.subscription_id
}

variable "subscription_id" {
  description = "Azure subscription ID that will own the resources."
  type        = string
}

variable "acr_name" {
  description = "Unique registry name."
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9]{5,50}$", var.acr_name))
    error_message = "acr_name must be 5-50 characters, lowercase letters and digits only."
  }
}

variable "project_name" {
  description = "Prefix used to name every resource."
  type        = string
  default     = "versatil"
}

variable "location" {
  description = "Azure region for all resources."
  type        = string
  default     = "Southeast Asia"
}

variable "aks_node_count" {
  description = "Number of worker nodes in the default node pool."
  type        = number
  default     = 2
}

variable "aks_vm_size" {
  description = "VM size of the AKS worker nodes."
  type        = string
  default     = "Standard_D2_v3"
}

variable "aks_zones" {
  description = "Availability zones for the default node pool."
  type        = list(string)
  default     = ["2", "3"]
}

variable "kubernetes_version" {
  description = "Kubernetes version. Null lets Azure pick the current default."
  type        = string
  default     = null
}

variable "grant_aks_acr_pull" {
  description = "Create the AcrPull role assignment so AKS can pull private images. Needs permission to create role assignments (Owner or User Access Administrator)."
  type        = bool
  default     = true
}

variable "acr_anonymous_pull" {
  description = "Allow unauthenticated image pulls. Keep false unless grant_aks_acr_pull is not possible."
  type        = bool
  default     = false
}
