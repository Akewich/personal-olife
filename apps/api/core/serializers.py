from typing import Any

from rest_framework import serializers


class VersionedChange(serializers.Serializer):
    id = serializers.UUIDField(required=False)
    version = serializers.IntegerField(min_value=1, max_value=2_147_483_647, required=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        if attrs["type"].startswith(("update", "delete")) and not {"id", "version"} <= attrs.keys():
            raise serializers.ValidationError("id and version are required.")
        return attrs
