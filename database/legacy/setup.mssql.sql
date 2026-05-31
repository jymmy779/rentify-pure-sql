-- ==========================================================
-- MSSQL (SQL Server) SETUP SCRIPT FOR RENTIFY APPLICATION
-- Run this file in SQL Server Management Studio (SSMS),
-- Azure Data Studio, or via sqlcmd.
-- ==========================================================

-- Create database if it doesn't exist
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'rentify')
BEGIN
    CREATE DATABASE rentify;
END
GO

USE rentify;
GO

-- Users table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
BEGIN
    CREATE TABLE users (
        id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
        email NVARCHAR(255) NOT NULL UNIQUE,
        password_hash NVARCHAR(MAX) NOT NULL,
        created_at DATETIME2 DEFAULT GETUTCDATE()
    );
END
GO

-- Tenants table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='tenants' AND xtype='U')
BEGIN
    CREATE TABLE tenants (
        id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(255) NOT NULL,
        address NVARCHAR(MAX),
        phone NVARCHAR(50),
        business_type NVARCHAR(100),
        status NVARCHAR(50) NOT NULL DEFAULT 'pending'
            CHECK (status IN ('active', 'pending', 'suspended')),
        created_at DATETIME2 DEFAULT GETUTCDATE()
    );
END
GO

-- Profiles table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='profiles' AND xtype='U')
BEGIN
    CREATE TABLE profiles (
        id NVARCHAR(36) PRIMARY KEY,
        email NVARCHAR(255) NOT NULL,
        full_name NVARCHAR(255),
        phone NVARCHAR(50),
        role NVARCHAR(50) NOT NULL DEFAULT 'pending'
            CHECK (role IN ('owner', 'admin', 'staff', 'pending', 'pending_owner')),
        tenant_id NVARCHAR(36),
        created_at DATETIME2 DEFAULT GETUTCDATE(),
        FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE SET NULL
    );
END
GO

-- Villas table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='villas' AND xtype='U')
BEGIN
    CREATE TABLE villas (
        id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(255) NOT NULL,
        address NVARCHAR(MAX),
        description NVARCHAR(MAX),
        status NVARCHAR(50) NOT NULL DEFAULT 'active'
            CHECK (status IN ('active', 'maintenance', 'inactive')),
        price DECIMAL(15,2) DEFAULT 0,
        bedrooms INT DEFAULT 0,
        bathrooms INT DEFAULT 0,
        capacity NVARCHAR(MAX),    -- Lưu JSON string
        amenities NVARCHAR(MAX),   -- Lưu JSON string
        villa_details NVARCHAR(MAX), -- Lưu JSON string
        images NVARCHAR(MAX),      -- Lưu JSON string
        map_link NVARCHAR(MAX),
        monthly_prices NVARCHAR(MAX), -- Lưu JSON string
        tenant_id NVARCHAR(36),
        created_at DATETIME2 DEFAULT GETUTCDATE(),
        updated_at DATETIME2 DEFAULT GETUTCDATE(),
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );
END
GO

-- Bookings table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='bookings' AND xtype='U')
BEGIN
    CREATE TABLE bookings (
        id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
        villa_id NVARCHAR(36) NOT NULL,
        tenant_id NVARCHAR(36),
        customer_name NVARCHAR(255) NOT NULL,
        customer_phone NVARCHAR(50),
        check_in DATETIME2 NOT NULL,
        check_out DATETIME2 NOT NULL,
        adults INT DEFAULT 1,
        children INT DEFAULT 0,
        total_amount DECIMAL(15,2) DEFAULT 0,
        deposit_amount DECIMAL(15,2) DEFAULT 0,
        status NVARCHAR(50) DEFAULT 'pending'
            CHECK (status IN ('pending', 'deposited', 'confirmed', 'cancelled', 'completed')),
        notes NVARCHAR(MAX),
        additional_services NVARCHAR(MAX), -- Lưu JSON string
        created_at DATETIME2 DEFAULT GETUTCDATE(),
        FOREIGN KEY (villa_id) REFERENCES villas(id) ON DELETE CASCADE,
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );
END
GO

-- Settings table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='settings' AND xtype='U')
BEGIN
    CREATE TABLE settings (
        id NVARCHAR(36) PRIMARY KEY DEFAULT NEWID(),
        [key] NVARCHAR(255) NOT NULL,
        value NVARCHAR(MAX),
        tenant_id NVARCHAR(36) NOT NULL,
        created_at DATETIME2 DEFAULT GETUTCDATE(),
        updated_at DATETIME2 DEFAULT GETUTCDATE(),
        CONSTRAINT idx_settings_key_tenant UNIQUE ([key], tenant_id),
        FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );
END
GO

-- Indexes
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_profiles_tenant_id')
    CREATE INDEX idx_profiles_tenant_id ON profiles(tenant_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_villas_tenant_id')
    CREATE INDEX idx_villas_tenant_id ON villas(tenant_id);
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_bookings_tenant_id')
    CREATE INDEX idx_bookings_tenant_id ON bookings(tenant_id);
GO

-- Insert default settings for new tenants (handled in app code)