using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using Abp.UI;

namespace DocumentFlow.Workflows.Engine;

/// <summary>
/// Pure domain evaluator cho biểu thức điều kiện dạng JSON AST (ADR-0007).
/// Hỗ trợ: ==, !=, >, >=, <, <=, and, or, not, in.
/// </summary>
public static class ConditionEvaluator
{
    private static readonly HashSet<string> SupportedOperators = new(StringComparer.OrdinalIgnoreCase)
    {
        "==", "!=", ">", ">=", "<", "<=", "and", "or", "not", "in"
    };

    public static void ValidateAst(JsonElement node)
    {
        if (node.ValueKind != JsonValueKind.Object)
        {
            throw new UserFriendlyException("Điều kiện AST phải là một JSON Object.");
        }

        if (!node.TryGetProperty("op", out var opProp) || opProp.ValueKind != JsonValueKind.String)
        {
            throw new UserFriendlyException("Điều kiện AST phải có thuộc tính 'op'.");
        }

        var op = opProp.GetString()?.ToLowerInvariant() ?? string.Empty;
        if (!SupportedOperators.Contains(op))
        {
            throw new UserFriendlyException($"Toán tử điều kiện '{op}' không được hỗ trợ.");
        }

        if (op == "and" || op == "or")
        {
            if (!node.TryGetProperty("children", out var children) ||
                children.ValueKind != JsonValueKind.Array ||
                children.GetArrayLength() == 0)
            {
                throw new UserFriendlyException($"Toán tử '{op}' phải có mảng 'children' không rỗng.");
            }

            foreach (var child in children.EnumerateArray())
            {
                ValidateAst(child);
            }
        }
        else if (op == "not")
        {
            if (!node.TryGetProperty("child", out var child))
            {
                throw new UserFriendlyException("Toán tử 'not' phải có thuộc tính 'child'.");
            }

            ValidateAst(child);
        }
        else
        {
            if (!node.TryGetProperty("left", out _) || !node.TryGetProperty("right", out _))
            {
                throw new UserFriendlyException($"Toán tử '{op}' phải có đủ hai vế 'left' và 'right'.");
            }
        }
    }

    public static bool Evaluate(JsonElement ast, IDictionary<string, object> formData)
    {
        if (ast.ValueKind == JsonValueKind.Null || ast.ValueKind == JsonValueKind.Undefined)
        {
            return true;
        }

        if (!ast.TryGetProperty("op", out var opProp) || opProp.ValueKind != JsonValueKind.String)
        {
            return false;
        }

        var op = opProp.GetString()?.ToLowerInvariant() ?? string.Empty;

        switch (op)
        {
            case "and":
                if (!ast.TryGetProperty("children", out var andChildren) || andChildren.ValueKind != JsonValueKind.Array)
                    return false;
                return andChildren.EnumerateArray().All(c => Evaluate(c, formData));

            case "or":
                if (!ast.TryGetProperty("children", out var orChildren) || orChildren.ValueKind != JsonValueKind.Array)
                    return false;
                return orChildren.EnumerateArray().Any(c => Evaluate(c, formData));

            case "not":
                if (!ast.TryGetProperty("child", out var child))
                    return false;
                return !Evaluate(child, formData);

            default:
                if (!ast.TryGetProperty("left", out var leftElem) || !ast.TryGetProperty("right", out var rightElem))
                    return false;

                var leftVal = ResolveOperand(leftElem, formData);
                var rightVal = ResolveOperand(rightElem, formData);
                return Compare(op, leftVal, rightVal);
        }
    }

    private static object ResolveOperand(JsonElement operand, IDictionary<string, object> formData)
    {
        if (operand.ValueKind != JsonValueKind.Object)
        {
            return ExtractJsonValue(operand);
        }

        if (operand.TryGetProperty("field", out var fieldProp) && fieldProp.ValueKind == JsonValueKind.String)
        {
            var fieldKey = fieldProp.GetString();
            if (fieldKey != null && formData != null && formData.TryGetValue(fieldKey, out var val))
            {
                return val is JsonElement je ? ExtractJsonValue(je) : val;
            }
            return null;
        }

        if (operand.TryGetProperty("const", out var constProp))
        {
            return ExtractJsonValue(constProp);
        }

        return null;
    }

    private static object ExtractJsonValue(JsonElement elem)
    {
        return elem.ValueKind switch
        {
            JsonValueKind.String => elem.GetString(),
            JsonValueKind.Number => elem.TryGetDecimal(out var dec) ? dec : elem.GetDouble(),
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            JsonValueKind.Array => elem.EnumerateArray().Select(ExtractJsonValue).ToList(),
            _ => null
        };
    }

    private static bool Compare(string op, object left, object right)
    {
        if (op == "in")
        {
            if (right is IEnumerable<object> list)
            {
                return list.Any(item => AreEqual(left, item));
            }
            return false;
        }

        if (op == "==") return AreEqual(left, right);
        if (op == "!=") return !AreEqual(left, right);

        if (TryToDecimal(left, out var leftNum) && TryToDecimal(right, out var rightNum))
        {
            return op switch
            {
                ">" => leftNum > rightNum,
                ">=" => leftNum >= rightNum,
                "<" => leftNum < rightNum,
                "<=" => leftNum <= rightNum,
                _ => false
            };
        }

        var cmp = string.Compare(Convert.ToString(left, CultureInfo.InvariantCulture),
                                 Convert.ToString(right, CultureInfo.InvariantCulture),
                                 StringComparison.OrdinalIgnoreCase);

        return op switch
        {
            ">" => cmp > 0,
            ">=" => cmp >= 0,
            "<" => cmp < 0,
            "<=" => cmp <= 0,
            _ => false
        };
    }

    private static bool AreEqual(object left, object right)
    {
        if (left == null && right == null) return true;
        if (left == null || right == null) return false;

        if (TryToDecimal(left, out var lDec) && TryToDecimal(right, out var rDec))
        {
            return lDec == rDec;
        }

        return string.Equals(
            Convert.ToString(left, CultureInfo.InvariantCulture),
            Convert.ToString(right, CultureInfo.InvariantCulture),
            StringComparison.OrdinalIgnoreCase);
    }

    private static bool TryToDecimal(object value, out decimal result)
    {
        if (value == null)
        {
            result = 0;
            return false;
        }

        if (value is decimal d) { result = d; return true; }
        if (value is int i) { result = i; return true; }
        if (value is long l) { result = l; return true; }
        if (value is double db) { result = Convert.ToDecimal(db); return true; }
        if (value is float fl) { result = Convert.ToDecimal(fl); return true; }

        return decimal.TryParse(value.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out result);
    }
}
