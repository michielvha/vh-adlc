#import <Foundation/Foundation.h>
#import <Vision/Vision.h>
#include <stdio.h>

int main(int argc, char **argv) {
    @autoreleasepool {
        if (argc != 2) return 2;
        NSString *path = [NSString stringWithUTF8String:argv[1]];
        VNRecognizeTextRequest *request = [VNRecognizeTextRequest new];
        request.recognitionLevel = VNRequestTextRecognitionLevelAccurate;
        VNImageRequestHandler *reader = [[VNImageRequestHandler alloc]
            initWithURL:[NSURL fileURLWithPath:path] options:@{}];
        if (![reader performRequests:@[request] error:NULL]) return 3;

        NSRegularExpression *pattern = [NSRegularExpression
            regularExpressionWithPattern:@"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
            options:NSRegularExpressionCaseInsensitive error:NULL];
        for (VNRecognizedTextObservation *observation in request.results) {
            NSString *line = [observation topCandidates:1].firstObject.string;
            if (!line.length) continue;
            line = [[line stringByReplacingOccurrencesOfString:@"–" withString:@"-"]
                stringByReplacingOccurrencesOfString:@"—" withString:@"-"];
            NSRange range = NSMakeRange(0, line.length);
            for (NSTextCheckingResult *match in [pattern matchesInString:line options:0 range:range]) {
                puts([line substringWithRange:match.range].lowercaseString.UTF8String);
            }
        }
    }
}
