-- CreateTable
CREATE TABLE `bib_numbers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `eventId` INTEGER NOT NULL,
    `bibNo` VARCHAR(191) NOT NULL,
    `status` ENUM('AVAILABLE', 'ASSIGNED', 'PRINTED', 'DAMAGED') NOT NULL DEFAULT 'AVAILABLE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `bib_numbers_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bib_assignments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bibNumberId` INTEGER NOT NULL,
    `registrationId` INTEGER NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `printStatus` ENUM('PENDING', 'PRINTING', 'PRINTED', 'DELIVERED') NOT NULL DEFAULT 'PENDING',
    `printedAt` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `bib_assignments_bibNumberId_key`(`bibNumberId`),
    UNIQUE INDEX `bib_assignments_registrationId_key`(`registrationId`),
    INDEX `bib_assignments_registrationId_idx`(`registrationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `print_jobs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `eventId` INTEGER NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `totalBibs` INTEGER NOT NULL,
    `printedCount` INTEGER NOT NULL DEFAULT 0,
    `startedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `print_jobs_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `print_job_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `printJobId` INTEGER NOT NULL,
    `bibAssignmentId` INTEGER NOT NULL,
    `status` ENUM('PENDING', 'PRINTED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `printedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `print_job_items_bibAssignmentId_key`(`bibAssignmentId`),
    INDEX `print_job_items_printJobId_idx`(`printJobId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bib_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `width` DOUBLE NOT NULL,
    `height` DOUBLE NOT NULL,
    `design` JSON NOT NULL,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `bib_assignments` ADD CONSTRAINT `bib_assignments_bibNumberId_fkey` FOREIGN KEY (`bibNumberId`) REFERENCES `bib_numbers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `print_job_items` ADD CONSTRAINT `print_job_items_printJobId_fkey` FOREIGN KEY (`printJobId`) REFERENCES `print_jobs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `print_job_items` ADD CONSTRAINT `print_job_items_bibAssignmentId_fkey` FOREIGN KEY (`bibAssignmentId`) REFERENCES `bib_assignments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
