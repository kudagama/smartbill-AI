
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization

folder = Path.home() / ".smartbill" / "auth_keys"
folder.mkdir(parents=True, exist_ok=True)

private_path = folder / "auth_private.p8"
public_path = folder / "auth_public.pub"

if private_path.exists() or public_path.exists():
    raise SystemExit("Authentication keys already exist.")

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

print("Authentication RSA keys generated.")
print(folder)
