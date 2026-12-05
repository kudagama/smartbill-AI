
import bcrypt
from getpass import getpass

password = getpass("Enter officer password: ")
confirm = getpass("Confirm password: ")

if password != confirm:
    raise SystemExit("Passwords do not match.")

if len(password) < 12 or len(password.encode()) > 72:
    raise SystemExit("Use at least 12 characters and at most 72 bytes.")

hashed = bcrypt.hashpw(
    password.encode("utf-8"),
    bcrypt.gensalt(rounds=12)
)

print("\nPassword Hash:")
print(hashed.decode("utf-8"))
