import pytest
import hashlib
import hmac
import urllib.parse
import json

from src.app.api.auth import verify_telegram_init_data

def test_verify_telegram_init_data_success():
    # Setup test credentials
    token = "123456789:TestToken"
    
    # Parameters to simulate Telegram WebApp initData
    user_data = {
        "id": 987654321,
        "first_name": "Test",
        "last_name": "User",
        "username": "testuser"
    }
    user_str = json.dumps(user_data, separators=(",", ":"))
    
    params = {
        "auth_date": "1717855000",
        "query_id": "AAH987654321",
        "user": user_str
    }
    
    # Alphabetically sorted data check string
    sorted_params = sorted(params.items())
    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted_params)
    
    # Compute secret key and hash
    secret_key = hmac.new(b"WebAppData", token.encode("utf-8"), hashlib.sha256).digest()
    computed_hash = hmac.new(secret_key, data_check_string.encode("utf-8"), hashlib.sha256).hexdigest()
    
    # Build the full raw init_data query string
    params_with_hash = params.copy()
    params_with_hash["hash"] = computed_hash
    init_data_qs = urllib.parse.urlencode(params_with_hash)
    
    # Execute verification
    result = verify_telegram_init_data(init_data_qs, token)
    
    # Assertions
    assert result is not None
    assert result["auth_date"] == "1717855000"
    assert result["query_id"] == "AAH987654321"
    
    # Parse and check the user data
    parsed_user = json.loads(result["user"])
    assert parsed_user["id"] == 987654321
    assert parsed_user["first_name"] == "Test"
    assert parsed_user["username"] == "testuser"


def test_verify_telegram_init_data_invalid_hash():
    token = "123456789:TestToken"
    init_data_qs = "auth_date=1717855000&query_id=AAH987654321&hash=wronghashvalue"
    
    result = verify_telegram_init_data(init_data_qs, token)
    assert result is None


def test_verify_telegram_init_data_missing_hash():
    token = "123456789:TestToken"
    init_data_qs = "auth_date=1717855000&query_id=AAH987654321"
    
    result = verify_telegram_init_data(init_data_qs, token)
    assert result is None
