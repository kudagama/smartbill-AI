
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization

folder = Path.home() / ".smartbill" / "cloud_keys_v2"
folder.mkdir(parents=True, exist_ok=True)

private_path = folder / "cloud_private.p8"
public_path = folder / "cloud_public.pub"

if private_path.exists() or public_path.exists():
    raise SystemExit("Keys already exist.")

key = rsa.generate_private_key(
    public_exponent=65537,
    key_size=2048
)

private_path.write_bytes(
    key.private_bytes(
        serialization.Encoding.DER,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption()
    )
)

public_path.write_bytes(
    key.public_key().public_bytes(
        serialization.Encoding.PEM,
        serialization.PublicFormat.SubjectPublicKeyInfo
    )
)

print("New cloud RSA keys generated successfully.")
print(folder)
