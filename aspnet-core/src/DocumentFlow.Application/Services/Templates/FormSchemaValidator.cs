using System;
using System.Collections.Generic;
using System.Text.Json;
using Abp.UI;

namespace DocumentFlow.Templates;

/// <summary>
/// Kiểm tra tính hợp lệ của JSON FormSchema trước khi lưu hoặc phát hành phiên bản.
/// </summary>
public static class FormSchemaValidator
{
    private static readonly HashSet<string> AllowedFieldTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "text", "number", "date", "dropdown", "file", "table"
    };

    public static void Validate(string formSchemaJson)
    {
        if (string.IsNullOrWhiteSpace(formSchemaJson))
        {
            throw new UserFriendlyException("Cấu trúc biểu mẫu (FormSchema) không được để trống.");
        }

        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(formSchemaJson);
        }
        catch (JsonException)
        {
            throw new UserFriendlyException("Cấu trúc biểu mẫu không phải là JSON hợp lệ.");
        }

        using (doc)
        {
            if (doc.RootElement.ValueKind != JsonValueKind.Object)
            {
                throw new UserFriendlyException("FormSchema phải là một JSON Object.");
            }

            if (!doc.RootElement.TryGetProperty("fields", out var fieldsElement) ||
                fieldsElement.ValueKind != JsonValueKind.Array)
            {
                throw new UserFriendlyException("FormSchema phải chứa mảng 'fields'.");
            }

            var fieldKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var fields = new List<JsonElement>();

            foreach (var field in fieldsElement.EnumerateArray())
            {
                if (field.ValueKind != JsonValueKind.Object)
                {
                    throw new UserFriendlyException("Mỗi trường trong biểu mẫu phải là một JSON Object.");
                }

                if (!field.TryGetProperty("key", out var keyProp) ||
                    keyProp.ValueKind != JsonValueKind.String ||
                    string.IsNullOrWhiteSpace(keyProp.GetString()))
                {
                    throw new UserFriendlyException("Mỗi trường phải có mã 'key' hợp lệ.");
                }

                var key = keyProp.GetString().Trim();
                if (!fieldKeys.Add(key))
                {
                    throw new UserFriendlyException($"Mã trường '{key}' bị trùng lặp trong biểu mẫu.");
                }

                if (!field.TryGetProperty("type", out var typeProp) ||
                    typeProp.ValueKind != JsonValueKind.String ||
                    !AllowedFieldTypes.Contains(typeProp.GetString() ?? string.Empty))
                {
                    throw new UserFriendlyException($"Loại trường dữ liệu của '{key}' không hợp lệ.");
                }

                var type = typeProp.GetString().ToLowerInvariant();
                if (type == "table")
                {
                    ValidateTableColumns(field, key);
                }

                fields.Add(field);
            }

            foreach (var field in fields)
            {
                if (field.TryGetProperty("visibleCondition", out var cond) &&
                    cond.ValueKind == JsonValueKind.Object &&
                    cond.TryGetProperty("field", out var targetFieldProp) &&
                    targetFieldProp.ValueKind == JsonValueKind.String)
                {
                    var targetField = targetFieldProp.GetString();
                    if (!string.IsNullOrWhiteSpace(targetField) && !fieldKeys.Contains(targetField))
                    {
                        throw new UserFriendlyException(
                            $"Điều kiện hiển thị đang tham chiếu đến trường '{targetField}' không tồn tại.");
                    }
                }
            }
        }
    }

    private static void ValidateTableColumns(JsonElement tableField, string fieldKey)
    {
        if (!tableField.TryGetProperty("columns", out var colsProp) ||
            colsProp.ValueKind != JsonValueKind.Array)
        {
            throw new UserFriendlyException($"Trường dạng bảng '{fieldKey}' phải khai báo mảng 'columns'.");
        }

        var colKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var col in colsProp.EnumerateArray())
        {
            if (!col.TryGetProperty("key", out var colKeyProp) ||
                colKeyProp.ValueKind != JsonValueKind.String ||
                string.IsNullOrWhiteSpace(colKeyProp.GetString()))
            {
                throw new UserFriendlyException($"Cột trong bảng '{fieldKey}' phải có mã 'key' hợp lệ.");
            }

            var colKey = colKeyProp.GetString().Trim();
            if (!colKeys.Add(colKey))
            {
                throw new UserFriendlyException($"Mã cột '{colKey}' bị trùng lặp trong bảng '{fieldKey}'.");
            }
        }
    }
}
