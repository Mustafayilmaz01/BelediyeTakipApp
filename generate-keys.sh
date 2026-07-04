#!/bin/bash
# JWT RSA Anahtar Çifti Oluşturma Scripti
# Kullanım: chmod +x generate-keys.sh && ./generate-keys.sh

set -e

KEYS_DIR="backend/src/main/resources/META-INF/resources"
mkdir -p "$KEYS_DIR"

echo "RSA anahtar çifti oluşturuluyor..."

# Private key
openssl genrsa -out "$KEYS_DIR/privateKey.pem" 2048

# Public key
openssl rsa -in "$KEYS_DIR/privateKey.pem" \
            -pubout -out "$KEYS_DIR/publicKey.pem"

echo "✓ Private key: $KEYS_DIR/privateKey.pem"
echo "✓ Public key:  $KEYS_DIR/publicKey.pem"
echo ""
echo "UYARI: Bu dosyaları .gitignore'a ekleyin!"
echo "  echo 'privateKey.pem' >> .gitignore"
