import requests
import sys
from datetime import datetime
import json

class PollinationAPITester:
    def __init__(self, base_url="https://browser-screensaver.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}/"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)

            print(f"   Response Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)}")
                    return True, response_data
                except:
                    print(f"   Response: {response.text}")
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error Response: {json.dumps(error_data, indent=2)}")
                except:
                    print(f"   Error Response: {response.text}")
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_create_status_check(self):
        """Test creating a status check"""
        test_data = {
            "client_name": f"test_client_{datetime.now().strftime('%H%M%S')}"
        }
        
        success, response = self.run_test(
            "Create Status Check",
            "POST",
            "status",
            200,
            data=test_data
        )
        
        if success and isinstance(response, dict):
            # Verify response structure
            required_fields = ['id', 'client_name', 'timestamp']
            for field in required_fields:
                if field not in response:
                    print(f"❌ Missing required field: {field}")
                    return False
            
            if response['client_name'] != test_data['client_name']:
                print(f"❌ Client name mismatch: expected {test_data['client_name']}, got {response['client_name']}")
                return False
                
            print(f"✅ Status check created with ID: {response['id']}")
            return True
        
        return False

    def test_get_status_checks(self):
        """Test retrieving all status checks"""
        success, response = self.run_test(
            "Get All Status Checks",
            "GET",
            "status",
            200
        )
        
        if success and isinstance(response, list):
            print(f"✅ Retrieved {len(response)} status checks")
            return True
        
        return False

    def test_backend_health(self):
        """Test if backend is responding"""
        try:
            response = requests.get(f"{self.base_url}/api/", timeout=5)
            if response.status_code == 200:
                print("✅ Backend is healthy and responding")
                return True
            else:
                print(f"❌ Backend health check failed: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Backend is not responding: {str(e)}")
            return False

def main():
    print("🚀 Starting Pollination Screensaver Backend API Tests")
    print("=" * 60)
    
    # Setup
    tester = PollinationAPITester()
    
    # Test backend health first
    if not tester.test_backend_health():
        print("\n❌ Backend is not accessible. Stopping tests.")
        return 1

    # Run API tests
    tests = [
        tester.test_root_endpoint,
        tester.test_create_status_check,
        tester.test_get_status_checks,
    ]
    
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
            tester.tests_run += 1

    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Backend API Test Results:")
    print(f"   Tests Run: {tester.tests_run}")
    print(f"   Tests Passed: {tester.tests_passed}")
    print(f"   Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All backend tests passed!")
        return 0
    else:
        print("⚠️  Some backend tests failed!")
        return 1

if __name__ == "__main__":
    sys.exit(main())