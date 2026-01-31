"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
const vscode = require("vscode");
const fs = require("fs");
const yaml = require("js-yaml");
function activate(context) {
    context.subscriptions.push(vscode.chat.createChatParticipant("yamlToJavaPoco", async (request, context, stream) => {
        const yamlPath = request.prompt.trim();
        if (!fs.existsSync(yamlPath)) {
            stream.markdown("❌ YAML file not found");
            return;
        }
        const yamlContent = fs.readFileSync(yamlPath, "utf8");
        const parsed = yaml.load(yamlContent);
        const className = "GeneratedPojo";
        const javaClass = generateJavaClasses(className, parsed);
        stream.markdown("```java\n" + javaClass + "\n```");
    }));
}
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
function generateJavaClasses(rootClassName, obj) {
    const classes = {};
    buildClass(rootClassName, obj, classes);
    // Output root class first, then others
    return Object.values(classes).join("\n\n");
}
function buildClass(className, obj, classes) {
    let fields = "";
    for (const key of Object.keys(obj)) {
        const value = obj[key];
        let type = resolveType(value);
        if (type === "Object" &&
            value &&
            typeof value === "object" &&
            !Array.isArray(value)) {
            const childClassName = capitalize(key);
            buildClass(childClassName, value, classes);
            type = childClassName;
        }
        else if (Array.isArray(value) &&
            value.length > 0 &&
            typeof value[0] === "object" &&
            value[0] !== null) {
            const childClassName = capitalize(key.slice(0, -1)); // crude plural to singular
            buildClass(childClassName, value[0], classes);
            type = `List<${childClassName}>`;
        }
        fields += `    private ${type} ${key};\n`;
    }
    const classDef = `public class ${className} {\n\n${fields}}`;
    classes[className] = classDef;
}
function resolveType(value) {
    if (typeof value === "number")
        return Number.isInteger(value) ? "int" : "double";
    if (typeof value === "boolean")
        return "boolean";
    if (value instanceof Date)
        return "LocalDateTime";
    if (typeof value === "string") {
        // ISO 8601 datetime: 2025-01-15T10:30:00Z or 2025-01-15T10:30:00+00:00
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(value)) {
            return "LocalDateTime";
        }
        // ISO 8601 date only: 2025-01-15
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return "LocalDate";
        }
        return "String";
    }
    if (Array.isArray(value))
        return "List<Object>";
    if (typeof value === "object" && value !== null)
        return "Object";
    return "String";
}
//# sourceMappingURL=extension.js.map