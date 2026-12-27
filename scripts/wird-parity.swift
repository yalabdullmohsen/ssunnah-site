// يشغّل حالات scripts/wird-cases.json على محرك التطبيق QuranWirdPlan ويكتب نتيجته (تُقارن بها نسخة الويب).
// الاستعمال: حزمة macOS مؤقتة تعتمد على app/SunnahNotifications، وهذا الملف هو main.swift:
//   swift run wp <wird-cases.json> [المنطقة الزمنية]   ← يطبع الملف نفسه بعد ملء expected.
import Foundation
import SunnahNotifications

let args = CommandLine.arguments
var cases = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: args[1]))) as! [[String: Any]]
var cal = Calendar(identifier: .gregorian)
cal.timeZone = TimeZone(identifier: args.count > 2 ? args[2] : "Asia/Kuwait")!

for i in cases.indices {
    let c = cases[i]
    let value = (c["value"] as! NSNumber).intValue
    let goal: QuranWirdGoal = c["kind"] as! String == "span" ? .span(days: value) : .daily(pages: Double(value))
    let plan = QuranWirdPlan(title: "t", startDay: c["startDay"] as! String, startPage: c["startPage"] as! Int,
                             totalPages: c["totalPages"] as! Int, goal: goal,
                             restWeekdays: Set(c["restWeekdays"] as! [Int]), ramadanDouble: false)
    let days = plan.schedule(calendar: cal)
    let readers = days.filter { !$0.isRest }
    func ranges(_ d: QuranWirdDay?) -> [[Int]] { d.map { plan.ranges(for: $0).map { [$0.lowerBound, $0.upperBound] } } ?? [] }
    cases[i]["expected"] = [
        "pages": days.map { $0.isRest ? -1 : $0.pages },
        "first": ranges(readers.first), "last": ranges(readers.last),
        "firstDay": days.first?.dayKey ?? "", "endDay": plan.endDay(calendar: cal) ?? "",
    ] as [String: Any]
}
let lines = try cases.map { String(data: try JSONSerialization.data(withJSONObject: $0, options: [.sortedKeys, .withoutEscapingSlashes]), encoding: .utf8)! }
print("[\n" + lines.joined(separator: ",\n") + "\n]")
