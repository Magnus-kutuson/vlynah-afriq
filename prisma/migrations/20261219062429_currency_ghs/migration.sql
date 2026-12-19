-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ShopSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "currency" TEXT NOT NULL DEFAULT 'GHS',
    "bankAccountName" TEXT NOT NULL DEFAULT '',
    "bankName" TEXT NOT NULL DEFAULT '',
    "bankAccountNumber" TEXT NOT NULL DEFAULT '',
    "whatsappNumber" TEXT NOT NULL DEFAULT '',
    "freeDeliveryOver" INTEGER,
    "nextOrderNumber" INTEGER NOT NULL DEFAULT 1001
);
INSERT INTO "new_ShopSettings" ("bankAccountName", "bankAccountNumber", "bankName", "currency", "freeDeliveryOver", "id", "nextOrderNumber", "whatsappNumber") SELECT "bankAccountName", "bankAccountNumber", "bankName", "currency", "freeDeliveryOver", "id", "nextOrderNumber", "whatsappNumber" FROM "ShopSettings";
DROP TABLE "ShopSettings";
ALTER TABLE "new_ShopSettings" RENAME TO "ShopSettings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
