package com.truncgil.isg.notification.infrastructure;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Path;
import java.security.PrivateKey;
import org.springframework.boot.ssl.pem.PemContent;

/** Reads a PKCS#8 private key given as PEM text or as a path to a PEM file. */
final class PemKeys {

    private PemKeys() {
    }

    static PrivateKey privateKey(String value) {
        try {
            PemContent pem = PemContent.isPresentInText(value)
                    ? PemContent.of(value)
                    : PemContent.load(Path.of(value.strip()));
            return pem.getPrivateKey();
        } catch (IOException ex) {
            throw new UncheckedIOException("Cannot read the private key file", ex);
        }
    }
}
