-- ============================================================
-- Mediqora Remedies â€” MySQL Schema (MySQL 8.0+ & MariaDB)
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `store_name` VARCHAR(255) DEFAULT 'Mediqora Remedies',
  `store_address` TEXT,
  `store_phone` VARCHAR(50),
  `store_email` VARCHAR(255),
  `store_gst` VARCHAR(50),
  `store_dl` VARCHAR(50),
  `currency` VARCHAR(20) DEFAULT 'INR',
  `low_qty` INT DEFAULT 10,
  `expiry_days` INT DEFAULT 90,
  `smtp_host` VARCHAR(255),
  `smtp_port` INT DEFAULT 587,
  `smtp_user` VARCHAR(255),
  `smtp_pass` VARCHAR(255),
  `smtp_from` VARCHAR(255),
  `smtp_name` VARCHAR(255),
  `smtp_secure` VARCHAR(10) DEFAULT 'tls',
  `setup_done` TINYINT(1) DEFAULT 1,
  `updated_at` DATETIME,
  `created_at` DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `username` VARCHAR(100) NOT NULL,
  `email` VARCHAR(255),
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) DEFAULT 'staff',
  `permissions` TEXT,
  `active` TINYINT(1) DEFAULT 1,
  `last_login` DATETIME,
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_username` (`username`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `type` VARCHAR(50) DEFAULT 'dosage'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `medicines` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `generic_name` VARCHAR(255),
  `company` VARCHAR(255),
  `category` VARCHAR(100),
  `custom_category` VARCHAR(100),
  `hsn_code` VARCHAR(50),
  `gst_percent` DECIMAL(5,2) DEFAULT 12.00,
  `description` TEXT,
  `rack_location` VARCHAR(100),
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_medicines_name` (`name`),
  INDEX `idx_medicines_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `suppliers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `contact` VARCHAR(255),
  `phone` VARCHAR(50),
  `email` VARCHAR(255),
  `address` TEXT,
  `gst_no` VARCHAR(50),
  `dl_no` VARCHAR(50),
  `updated_at` DATETIME,
  `created_at` DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `batches` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `medicine_id` INT NOT NULL,
  `batch_no` VARCHAR(100) NOT NULL,
  `mfg_date` DATE,
  `expiry_date` DATE,
  `quantity` INT DEFAULT 0,
  `purchase_price` DECIMAL(10,4) DEFAULT 0,
  `mrp` DECIMAL(10,4) DEFAULT 0,
  `supplier_id` INT,
  `strip_qty` INT DEFAULT 1,
  `packing_type` VARCHAR(50),
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_batches_med` (`medicine_id`),
  INDEX `idx_batches_exp` (`expiry_date`),
  INDEX `idx_batches_qty` (`quantity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `supplier_users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `supplier_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `username` VARCHAR(100) NOT NULL,
  `email` VARCHAR(255),
  `phone` VARCHAR(50),
  `password` VARCHAR(255) NOT NULL,
  `active` TINYINT(1) DEFAULT 1,
  `verified` TINYINT(1) DEFAULT 1,
  `last_login` DATETIME,
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_sup_users_sup` (`supplier_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50),
  `email` VARCHAR(255),
  `address` TEXT,
  `dob` DATE,
  `password` VARCHAR(255),
  `active` TINYINT(1) DEFAULT 1,
  `verified` TINYINT(1) DEFAULT 1,
  `last_login` DATETIME,
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_customers_email` (`email`),
  INDEX `idx_customers_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `discounts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `type` VARCHAR(20) DEFAULT 'percent',
  `value` DECIMAL(10,2) DEFAULT 0,
  `min_amount` DECIMAL(10,2) DEFAULT 0,
  `active` TINYINT(1) DEFAULT 1,
  `updated_at` DATETIME,
  `created_at` DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sales` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `customer_id` INT,
  `sale_date` DATE,
  `total_amount` DECIMAL(12,2) DEFAULT 0,
  `gst_amount` DECIMAL(12,2) DEFAULT 0,
  `discount_amount` DECIMAL(12,2) DEFAULT 0,
  `discount_id` INT,
  `grand_total` DECIMAL(12,2) DEFAULT 0,
  `payment_method` VARCHAR(50) DEFAULT 'cash',
  `upi_ref` VARCHAR(100),
  `cheque_no` VARCHAR(100),
  `cheque_bank` VARCHAR(100),
  `cheque_date` DATE,
  `created_by` INT,
  `created_at` DATETIME,
  INDEX `idx_sales_date` (`sale_date`),
  INDEX `idx_sales_cust` (`customer_id`),
  INDEX `idx_sales_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sales_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `sale_id` INT NOT NULL,
  `medicine_id` INT NOT NULL,
  `batch_id` INT NOT NULL,
  `quantity` INT NOT NULL,
  `mrp` DECIMAL(10,4) DEFAULT 0,
  `price` DECIMAL(12,2) DEFAULT 0,
  INDEX `idx_si_sale` (`sale_id`),
  INDEX `idx_si_med` (`medicine_id`),
  INDEX `idx_si_batch` (`batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `purchase_orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `supplier_id` INT NOT NULL,
  `po_date` DATE,
  `status` VARCHAR(50) DEFAULT 'pending',
  `total` DECIMAL(12,2) DEFAULT 0,
  `notes` TEXT,
  `shipped_at` DATETIME,
  `received_at` DATETIME,
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_po_sup` (`supplier_id`),
  INDEX `idx_po_date` (`po_date`),
  INDEX `idx_po_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `po_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `po_id` INT NOT NULL,
  `medicine_id` INT NOT NULL,
  `quantity` INT NOT NULL,
  `unit` VARCHAR(50) DEFAULT 'Strip',
  `price` DECIMAL(10,2) DEFAULT 0,
  `mrp` DECIMAL(10,4) DEFAULT 0,
  `received_qty` INT DEFAULT 0,
  `updated_at` DATETIME,
  INDEX `idx_poi_po` (`po_id`),
  INDEX `idx_poi_med` (`medicine_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `returns` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `sale_id` INT NOT NULL,
  `reason` TEXT,
  `refund_amount` DECIMAL(12,2) DEFAULT 0,
  `status` VARCHAR(50) DEFAULT 'pending',
  `stock_adjusted` TINYINT(1) DEFAULT 0,
  `requested_by` VARCHAR(50),
  `customer_id` INT,
  `created_by` INT,
  `updated_at` DATETIME,
  `created_at` DATETIME,
  INDEX `idx_ret_sale` (`sale_id`),
  INDEX `idx_ret_cust` (`customer_id`),
  INDEX `idx_ret_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `return_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `return_id` INT NOT NULL,
  `sale_item_id` INT NOT NULL,
  `quantity` INT NOT NULL,
  `price` DECIMAL(12,2) DEFAULT 0,
  INDEX `idx_ri_ret` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stock_adjustments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `batch_id` INT NOT NULL,
  `medicine_id` INT NOT NULL,
  `type` VARCHAR(20) NOT NULL,
  `quantity` INT NOT NULL,
  `reason` VARCHAR(255),
  `old_qty` INT DEFAULT 0,
  `new_qty` INT DEFAULT 0,
  `user_id` INT,
  `created_at` DATETIME,
  INDEX `idx_sa_batch` (`batch_id`),
  INDEX `idx_sa_med` (`medicine_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `ip` VARCHAR(45),
  `context` VARCHAR(50),
  `ts` DATETIME,
  INDEX `idx_la_ip_ctx` (`ip`, `context`),
  INDEX `idx_la_ts` (`ts`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `supplier_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `supplier_id` INT NOT NULL,
  `supplier_name` VARCHAR(255),
  `sender_email` VARCHAR(255),
  `subject` VARCHAR(255),
  `message` TEXT,
  `direction` VARCHAR(10) DEFAULT 'in',
  `reply` TEXT,
  `replied_at` DATETIME,
  `status` VARCHAR(20) DEFAULT 'unread',
  `created_at` DATETIME,
  INDEX `idx_sm_sup` (`supplier_id`),
  INDEX `idx_sm_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `patient_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `customer_id` INT NOT NULL,
  `direction` VARCHAR(10) DEFAULT 'in',
  `message` TEXT,
  `file_path` VARCHAR(500),
  `file_name` VARCHAR(255),
  `file_type` VARCHAR(50),
  `is_read` TINYINT(1) DEFAULT 0,
  `created_by` INT,
  `created_at` DATETIME,
  INDEX `idx_pm_cust` (`customer_id`),
  INDEX `idx_pm_read` (`is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
