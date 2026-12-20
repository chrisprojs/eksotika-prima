CREATE TABLE IF NOT EXISTS ProductEmbeddedVector (
    productId INTEGER NOT NULL PRIMARY KEY,
    embeddedVector F16_BLOB(1024) NOT NULL, -- or F32_BLOB(4096) if keeping full dims
    model TEXT NOT NULL,
    FOREIGN KEY (productId) REFERENCES Product(productId) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_embedded_vector
ON ProductEmbeddedVector (
    libsql_vector_idx(embeddedVector, 'metric=cosine')
);