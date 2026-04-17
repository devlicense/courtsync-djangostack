from rest_framework import serializers


class CourtCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    type = serializers.ChoiceField(
        choices=["singles", "doubles", "multi"], required=False, default="doubles"
    )
    surface = serializers.ChoiceField(
        choices=["wooden", "synthetic", "cement", "mat"],
        required=False,
        default="synthetic",
    )
    isActive = serializers.BooleanField(required=False, default=True)


class CourtUpdateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100, required=False)
    type = serializers.ChoiceField(
        choices=["singles", "doubles", "multi"], required=False
    )
    surface = serializers.ChoiceField(
        choices=["wooden", "synthetic", "cement", "mat"], required=False
    )
    isActive = serializers.BooleanField(required=False)
