"""Generate a local Root CA and SAN server certificate for LAN HTTPS development."""

from __future__ import annotations

import argparse
import ipaddress
import pathlib
import shutil
from datetime import UTC, datetime, timedelta

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID


def _create_root_ca(certs_dir: pathlib.Path) -> tuple[rsa.RSAPrivateKey, x509.Certificate]:
    ca_key_path = certs_dir / "ingeco-local-ca.key"
    ca_crt_path = certs_dir / "ingeco-local-ca.crt"

    if ca_key_path.exists() and ca_crt_path.exists():
        key = serialization.load_pem_private_key(ca_key_path.read_bytes(), password=None)
        cert = x509.load_pem_x509_certificate(ca_crt_path.read_bytes())
        assert isinstance(key, rsa.RSAPrivateKey)
        return key, cert

    ca_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    subject = issuer = x509.Name(
        [
            x509.NameAttribute(NameOID.COUNTRY_NAME, "FR"),
            x509.NameAttribute(NameOID.ORGANIZATION_NAME, "INGECO Territoires 93 Local Dev"),
            x509.NameAttribute(NameOID.COMMON_NAME, "INGECO Local Dev Root CA"),
        ]
    )
    now = datetime.now(UTC) - timedelta(minutes=5)
    ca_cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(ca_key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now)
        .not_valid_after(now + timedelta(days=3650))
        .add_extension(x509.BasicConstraints(ca=True, path_length=0), critical=True)
        .add_extension(
            x509.KeyUsage(
                digital_signature=True,
                key_encipherment=False,
                key_cert_sign=True,
                crl_sign=True,
                content_commitment=False,
                data_encipherment=False,
                key_agreement=False,
                encipher_only=False,
                decipher_only=False,
            ),
            critical=True,
        )
        .add_extension(
            x509.SubjectKeyIdentifier.from_public_key(ca_key.public_key()),
            critical=False,
        )
        .sign(ca_key, hashes.SHA256())
    )
    ca_key_path.write_bytes(
        ca_key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.TraditionalOpenSSL,
            serialization.NoEncryption(),
        )
    )
    ca_crt_path.write_bytes(ca_cert.public_bytes(serialization.Encoding.PEM))
    return ca_key, ca_cert


def generate_certs(
    certs_dir: pathlib.Path,
    public_ca_path: pathlib.Path | None,
    ips: list[str],
    dns_names: list[str],
) -> None:
    certs_dir.mkdir(parents=True, exist_ok=True)
    ca_key, ca_cert = _create_root_ca(certs_dir)

    server_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    san_entries: list[x509.GeneralName] = [x509.DNSName(name) for name in dns_names]
    for raw_ip in ips:
        san_entries.append(x509.IPAddress(ipaddress.ip_address(raw_ip)))

    now = datetime.now(UTC) - timedelta(minutes=5)
    subject = x509.Name(
        [
            x509.NameAttribute(NameOID.COUNTRY_NAME, "FR"),
            x509.NameAttribute(NameOID.ORGANIZATION_NAME, "INGECO Territoires 93"),
            x509.NameAttribute(NameOID.COMMON_NAME, "localhost"),
        ]
    )
    server_cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(ca_cert.subject)
        .public_key(server_key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now)
        .not_valid_after(now + timedelta(days=825))
        .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
        .add_extension(
            x509.KeyUsage(
                digital_signature=True,
                key_encipherment=True,
                key_cert_sign=False,
                crl_sign=False,
                content_commitment=False,
                data_encipherment=False,
                key_agreement=False,
                encipher_only=False,
                decipher_only=False,
            ),
            critical=True,
        )
        .add_extension(
            x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]),
            critical=False,
        )
        .add_extension(x509.SubjectAlternativeName(san_entries), critical=False)
        .add_extension(
            x509.AuthorityKeyIdentifier.from_issuer_public_key(ca_key.public_key()),
            critical=False,
        )
        .sign(ca_key, hashes.SHA256())
    )

    (certs_dir / "localhost.key").write_bytes(
        server_key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.TraditionalOpenSSL,
            serialization.NoEncryption(),
        )
    )
    (certs_dir / "localhost.crt").write_bytes(server_cert.public_bytes(serialization.Encoding.PEM))

    if public_ca_path is not None:
        public_ca_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(certs_dir / "ingeco-local-ca.crt", public_ca_path)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate local HTTPS CA and SAN certificates.")
    parser.add_argument("--out-dir", type=pathlib.Path, default=pathlib.Path("certs"))
    parser.add_argument(
        "--public-ca",
        type=pathlib.Path,
        default=pathlib.Path("public/certs/ingeco-local-ca.crt"),
    )
    parser.add_argument("--ip", action="append", dest="ips", default=[])
    parser.add_argument("--dns", action="append", dest="dns", default=[])
    args = parser.parse_args()

    ips = list(dict.fromkeys(["127.0.0.1", "::1", *args.ips]))
    dns_names = list(dict.fromkeys(["localhost", "front", *args.dns]))
    generate_certs(args.out_dir, args.public_ca, ips, dns_names)


if __name__ == "__main__":
    main()
