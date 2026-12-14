from django.core.management import call_command
from django.db import migrations


def create_cache_table(apps, schema_editor):
    # Reads the table name from settings.CACHES; does nothing if it already exists.
    call_command("createcachetable", database=schema_editor.connection.alias)


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]

    operations = [migrations.RunPython(create_cache_table, migrations.RunPython.noop)]
