ALTER TABLE "Book" ADD COLUMN "openLibraryWorkId" TEXT;

CREATE UNIQUE INDEX "Book_openLibraryWorkId_key" ON "Book"("openLibraryWorkId");
