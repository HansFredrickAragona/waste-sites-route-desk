"""Original route scope must survive pin updates."""
import copy
import unittest
from build_driver_schedule_v7 import build_v7

class ReviewedScheduleTest(unittest.TestCase):
    def test_corrected_identity_preserves_route_and_all_other_stops(self):
        base = [{"driver": {"name": "A"}, "schedule": [{"day": "Tuesday", "time": "3am", "area": {
            "name": "Partial route", "details": [{"barangay": "Irisan", "pick up time": "Original", "sites": [
                {"site_name": "Site 5", "latitude": 16, "longitude": 120},
                {"site_name": "Unmatched", "latitude": 17, "longitude": 120},
            ]}, {"barangay": "Other", "sites": [{"site_name": "Keep"}]}]}}]}]
        pins = [{"id": "corrected", "name": "New name", "sourceNames": ["Site 5"], "latitude": 16.1, "longitude": 120.1,
                 "schedule": [{"pick-up": {"day": "Friday"}}]},
                {"id": "new", "name": "New stop", "latitude": 18, "longitude": 120}]
        review = {"barangays": [{"name": "Irisan", "confirmed": True, "pins": pins}]}
        before = copy.deepcopy((base, review))
        result = build_v7(base, review, "review.json")
        sites = result['schedule'][0]['schedule'][0]['area']['details'][0]['sites']
        self.assertEqual(len(sites), 2)
        self.assertEqual(sites[0]['site_name'], 'New name')
        self.assertEqual(sites[0]['latitude'], 16.1)
        self.assertEqual(sites[1], base[0]['schedule'][0]['area']['details'][0]['sites'][1])
        restored = copy.deepcopy(result['schedule'])
        restored[0]['schedule'][0]['area']['details'][0]['sites'][0] = sites[0]['original_schedule_site']
        self.assertEqual(restored, base)
        self.assertEqual(result['confirmed_site_update']['pending_assignments'][0]['id'], 'new')
        self.assertEqual(result['confirmed_site_update']['reverification_barangays'], ['Irisan'])
        self.assertEqual((base, review), before)

    def test_ambiguous_names_never_assign_a_new_pin(self):
        base = [{"driver": "A", "schedule": [{"day": "Monday", "area": {"details": [
            {"barangay": "Test", "sites": [{"site_name": "Site 1", "latitude": 16, "longitude": 120}]}]}}]}]
        review = {"barangays": [{"name": "Test", "confirmed": True, "pins": [
            {"id": str(i), "name": "New", "sourceNames": ["Site 1"], "latitude": 16+i, "longitude": 120} for i in range(2)]}]}
        result = build_v7(base, review, 'review.json')
        self.assertEqual(result['schedule'], base)
        self.assertEqual(len(result['confirmed_site_update']['pending_assignments']), 2)

if __name__ == '__main__':
    unittest.main()
