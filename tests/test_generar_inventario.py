import unittest

from tools.generar_inventario import build, clean, number, to_firestore


class InventoryImportTests(unittest.TestCase):
    def test_build_consolidates_licenses_and_deduplicates_owners(self):
        records = [
            {
                "inLicencia": "2",
                "vcNombreSoftware": "Sistema A",
                "KeyUser": "Ana",
                "vcNombreDepartamento": "Tecnologia",
                "inCantidad_licencias": "3",
                "dePrecioME": "1,234.50",
            },
            {
                "inLicencia": "2",
                "vcNombreSoftware": "Sistema A",
                "KeyUser": "Ana",
                "vcNombreDepartamento": "Tecnologia",
            },
            {
                "inLicencia": "1",
                "vcNombreSoftware": "Sistema B",
                "KeyUser": "Luis",
                "vcNombreDepartamento": "Finanzas",
            },
            {"inLicencia": None, "KeyUser": "Sin licencia"},
        ]

        licenses = build(records)

        self.assertEqual([item["id"] for item in licenses], [1, 2])
        self.assertEqual(licenses[1]["records"], 2)
        self.assertEqual(licenses[1]["owners"], [{"name": "Ana", "area": "Tecnologia"}])
        self.assertEqual(licenses[1]["qty"], 3)
        self.assertEqual(licenses[1]["priceME"], 1234.5)

    def test_clean_and_number_normalize_empty_values_and_commas(self):
        self.assertIsNone(clean(" NULL "))
        self.assertIsNone(clean("-"))
        self.assertEqual(number("1,234.50"), 1234.5)
        self.assertEqual(number("n/a", default=0), 0)

    def test_to_firestore_serializes_nested_values(self):
        value = {"name": "Licencia", "owners": [{"name": "Ana"}], "active": True}

        self.assertEqual(
            to_firestore(value),
            {
                "mapValue": {
                    "fields": {
                        "name": {"stringValue": "Licencia"},
                        "owners": {
                            "arrayValue": {
                                "values": [
                                    {
                                        "mapValue": {
                                            "fields": {
                                                "name": {"stringValue": "Ana"}
                                            }
                                        }
                                    }
                                ]
                            }
                        },
                        "active": {"booleanValue": True},
                    }
                }
            },
        )


if __name__ == "__main__":
    unittest.main()
