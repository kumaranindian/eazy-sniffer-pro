import { ApiCall } from '../types/apiTypes';

export const CodeGenerator = {
  toCurl(call: ApiCall): string {
    let curl = `curl -X ${call.method} '${call.url}'`;

    // Add headers
    Object.entries(call.requestHeaders).forEach(([key, value]) => {
      curl += ` \\\n  -H '${key}: ${value}'`;
    });

    // Add body
    if (call.requestBody) {
      const body = typeof call.requestBody === 'string'
        ? call.requestBody
        : JSON.stringify(call.requestBody);
      curl += ` \\\n  -d '${body.replace(/'/g, "\\'")}'`;
    }

    return curl;
  },

  toDartFlutter(call: ApiCall): string {
    let code = `// pubspec.yaml: add dependency\n// dependencies:\n//   http: ^1.1.0\n\n`;
    code += `import 'dart:convert';\nimport 'package:http/http.dart' as http;\n\n`;
    code += `Future<void> makeRequest() async {\n`;
    code += `  final url = Uri.parse('${call.url}');\n`;
    if (Object.keys(call.requestHeaders).length > 0) {
      code += `  final headers = <String, String>{\n`;
      Object.entries(call.requestHeaders).forEach(([k, v], i, arr) => {
        code += `    '${k}': '${v}'${i < arr.length - 1 ? ',' : ''}\n`;
      });
      code += `  };\n`;
    } else {
      code += `  final headers = <String, String>{};\n`;
    }
    if (call.requestBody) {
      const body = typeof call.requestBody === 'string' ? call.requestBody : JSON.stringify(call.requestBody, null, 2);
      code += `  final body = ${typeof call.requestBody === 'string' ? `'''${body}'''` : `jsonEncode(${body})`};\n`;
    }
    const method = call.method.toUpperCase();
    if (['GET', 'HEAD'].includes(method)) {
      code += `  final res = await http.${method.toLowerCase()}(url, headers: headers);\n`;
    } else {
      code += `  final res = await http.${method.toLowerCase()}(url, headers: headers${call.requestBody ? ', body: body' : ''});\n`;
    }
    code += `  if (res.statusCode >= 200 && res.statusCode < 300) {\n`;
    code += `    print(res.body);\n`;
    code += `  } else {\n`;
    code += `    throw Exception('Request failed: ${'${res.statusCode}'}');\n`;
    code += `  }\n`;
    code += `}\n`;
    return code;
  },

  toNextJs(call: ApiCall): string {
    let code = `// Next.js (App Router) server action or route handler example\n`;
    code += `export async function run() {\n`;
    code += `  const res = await fetch('${call.url}', {\n`;
    code += `    method: '${call.method}',\n`;
    if (Object.keys(call.requestHeaders).length > 0) {
      code += `    headers: {\n`;
      Object.entries(call.requestHeaders).forEach(([k, v], i, arr) => {
        code += `      '${k}': '${v}'${i < arr.length - 1 ? ',' : ''}\n`;
      });
      code += `    },\n`;
    }
    if (call.requestBody) {
      const body = typeof call.requestBody === 'string' ? call.requestBody : JSON.stringify(call.requestBody, null, 2);
      code += `    body: ${typeof call.requestBody === 'string' ? `'${body.replace(/'/g, "\\'")}'` : `JSON.stringify(${body})`},\n`;
    }
    code += `    cache: 'no-store'\n`;
    code += `  });\n`;
    code += `  if (!res.ok) throw new Error('Request failed ' + res.status);\n`;
    code += `  const data = await res.json().catch(async () => await res.text());\n`;
    code += `  console.log(data);\n`;
    code += `}\n`;
    return code;
  },

  toJavaScriptFetch(call: ApiCall): string {
    let code = `fetch('${call.url}', {\n`;
    code += `  method: '${call.method}',\n`;

    // Add headers
    if (Object.keys(call.requestHeaders).length > 0) {
      code += `  headers: {\n`;
      Object.entries(call.requestHeaders).forEach(([key, value], index, arr) => {
        code += `    '${key}': '${value}'${index < arr.length - 1 ? ',' : ''}\n`;
      });
      code += `  },\n`;
    }

    // Add body
    if (call.requestBody) {
      const body = typeof call.requestBody === 'string'
        ? call.requestBody
        : JSON.stringify(call.requestBody, null, 2);
      code += `  body: ${typeof call.requestBody === 'string' ? `'${body}'` : `JSON.stringify(${body})`}\n`;
    }

    code += `})\n`;
    code += `  .then(response => response.json())\n`;
    code += `  .then(data => console.log(data))\n`;
    code += `  .catch(error => console.error('Error:', error));`;

    return code;
  },

  toAxios(call: ApiCall): string {
    let code = `axios({\n`;
    code += `  method: '${call.method.toLowerCase()}',\n`;
    code += `  url: '${call.url}',\n`;

    // Add headers
    if (Object.keys(call.requestHeaders).length > 0) {
      code += `  headers: {\n`;
      Object.entries(call.requestHeaders).forEach(([key, value], index, arr) => {
        code += `    '${key}': '${value}'${index < arr.length - 1 ? ',' : ''}\n`;
      });
      code += `  },\n`;
    }

    // Add body
    if (call.requestBody) {
      code += `  data: ${JSON.stringify(call.requestBody, null, 4).split('\n').join('\n  ')}\n`;
    }

    code += `})\n`;
    code += `  .then(response => console.log(response.data))\n`;
    code += `  .catch(error => console.error('Error:', error));`;

    return code;
  },

  toPythonRequests(call: ApiCall): string {
    let code = `import requests\n\n`;
    code += `url = '${call.url}'\n`;

    // Add headers
    if (Object.keys(call.requestHeaders).length > 0) {
      code += `headers = {\n`;
      Object.entries(call.requestHeaders).forEach(([key, value], index, arr) => {
        code += `    '${key}': '${value}'${index < arr.length - 1 ? ',' : ''}\n`;
      });
      code += `}\n`;
    }

    // Add body
    if (call.requestBody) {
      code += `data = ${JSON.stringify(call.requestBody, null, 4).split('\n').join('\n')}\n`;
    }

    code += `\nresponse = requests.${call.method.toLowerCase()}(url`;
    if (Object.keys(call.requestHeaders).length > 0) {
      code += `, headers=headers`;
    }
    if (call.requestBody) {
      code += `, json=data`;
    }
    code += `)\n`;
    code += `print(response.json())`;

    return code;
  },

  toJavaHttpClient(call: ApiCall): string {
    let code = `import java.net.http.*;\n`;
    code += `import java.net.URI;\n\n`;
    code += `HttpClient client = HttpClient.newHttpClient();\n\n`;

    // Build request
    code += `HttpRequest request = HttpRequest.newBuilder()\n`;
    code += `    .uri(URI.create("${call.url}"))\n`;
    code += `    .method("${call.method}", `;

    if (call.requestBody) {
      const body = typeof call.requestBody === 'string'
        ? call.requestBody
        : JSON.stringify(call.requestBody);
      code += `HttpRequest.BodyPublishers.ofString("${body.replace(/"/g, '\\"')}"))\n`;
    } else {
      code += `HttpRequest.BodyPublishers.noBody())\n`;
    }

    // Add headers
    Object.entries(call.requestHeaders).forEach(([key, value]) => {
      code += `    .header("${key}", "${value}")\n`;
    });

    code += `    .build();\n\n`;
    code += `HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());\n`;
    code += `System.out.println(response.body());`;

    return code;
  },

  generate(call: ApiCall, language: 'curl' | 'javascript' | 'axios' | 'python' | 'java' | 'dart' | 'nextjs'): string {
    switch (language) {
      case 'curl':
        return this.toCurl(call);
      case 'javascript':
        return this.toJavaScriptFetch(call);
      case 'axios':
        return this.toAxios(call);
      case 'python':
        return this.toPythonRequests(call);
      case 'java':
        return this.toJavaHttpClient(call);
      case 'dart':
        return this.toDartFlutter(call);
      case 'nextjs':
        return this.toNextJs(call);
      default:
        return '';
    }
  },
};
