from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization

key_dir = Path.home() / ".smartbill" / "keys"
key_dir.mkdir(parents=True, exist_ok=True)

private_path = key_dir / "rsa_key.p8"
public_path = key_dir / "rsa_key.pub"

if private_path.exists() or public_path.exists():
    raise SystemExit("Keys already exist. Aborting to avoid overwrite.")

private_key = rsa.generate_private_key(
    public_exponent=65537,
    key_size=2048
)

private_path.write_bytes(
    private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption()
    )
)

public_path.write_bytes(
    private_key.public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo
    )
)

print("RSA keys generated successfully!")
print("Private key:", private_path)
print("Public key:", public_path)