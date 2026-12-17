-- CreateTable
CREATE TABLE `race_results` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `eventId` INTEGER NOT NULL,
    `bibNumber` VARCHAR(191) NOT NULL,
    `userId` INTEGER NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `categoryName` VARCHAR(191) NOT NULL,
    `gunTime` VARCHAR(191) NOT NULL,
    `chipTime` VARCHAR(191) NOT NULL,
    `pace` VARCHAR(191) NOT NULL,
    `distance` DOUBLE NOT NULL,
    `rank` INTEGER NULL,
    `categoryRank` INTEGER NULL,
    `genderRank` INTEGER NULL,
    `status` ENUM('DNS', 'DNF', 'FINISHED') NOT NULL DEFAULT 'FINISHED',
    `finishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `race_results_eventId_idx`(`eventId`),
    INDEX `race_results_bibNumber_idx`(`bibNumber`),
    INDEX `race_results_eventId_bibNumber_idx`(`eventId`, `bibNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `photo_galleries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `eventId` INTEGER NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `thumbnailUrl` VARCHAR(191) NULL,
    `caption` VARCHAR(191) NULL,
    `bibTags` VARCHAR(191) NULL,
    `photographer` VARCHAR(191) NULL,
    `takenAt` DATETIME(3) NULL,
    `isPublic` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `photo_galleries_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `photo_tags` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `photoId` INTEGER NOT NULL,
    `bibNumber` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `photo_tags_bibNumber_idx`(`bibNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `certificates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `eventId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `bibNumber` VARCHAR(191) NOT NULL,
    `resultId` INTEGER NOT NULL,
    `templateId` INTEGER NULL,
    `certificateUrl` VARCHAR(191) NULL,
    `generatedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `certificates_resultId_key`(`resultId`),
    INDEX `certificates_eventId_idx`(`eventId`),
    INDEX `certificates_bibNumber_idx`(`bibNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `race_stats` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `eventId` INTEGER NOT NULL,
    `totalFinishers` INTEGER NOT NULL DEFAULT 0,
    `totalDNF` INTEGER NOT NULL DEFAULT 0,
    `totalDNS` INTEGER NOT NULL DEFAULT 0,
    `maleFinishers` INTEGER NOT NULL DEFAULT 0,
    `femaleFinishers` INTEGER NOT NULL DEFAULT 0,
    `avgFinishTime` VARCHAR(191) NULL,
    `fastestTime` VARCHAR(191) NULL,
    `slowestTime` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `race_stats_eventId_key`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `photo_tags` ADD CONSTRAINT `photo_tags_photoId_fkey` FOREIGN KEY (`photoId`) REFERENCES `photo_galleries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `certificates` ADD CONSTRAINT `certificates_resultId_fkey` FOREIGN KEY (`resultId`) REFERENCES `race_results`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
