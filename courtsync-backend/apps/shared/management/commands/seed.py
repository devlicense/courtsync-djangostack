"""`python manage.py seed` — thin wrapper over `scripts.seed`."""

from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Populate the MongoDB database with the CourtSync sample data."

    def handle(self, *args, **options):
        from scripts.seed import seed
        seed()
