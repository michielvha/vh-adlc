#import <AppKit/AppKit.h>
#import <CoreGraphics/CoreGraphics.h>
#import <ImageIO/ImageIO.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#include <math.h>
#include <sys/stat.h>

__attribute__((noreturn)) static void finish(int status, const char *message) {
    puts(message);
    exit(status);
}

static void writePNG(CGImageRef image, NSString *path) {
    NSMutableData *data = [NSMutableData data];
    CGImageDestinationRef encoder = CGImageDestinationCreateWithData(
        (__bridge CFMutableDataRef)data, CFSTR("public.png"), 1, NULL);
    if (!encoder) finish(1, "Could not create PNG encoder");
    CGImageDestinationAddImage(encoder, image, NULL);
    BOOL encoded = CGImageDestinationFinalize(encoder);
    CFRelease(encoder);
    if (!encoded || ![data writeToFile:path options:NSDataWritingWithoutOverwriting error:NULL]) {
        finish(1, "Could not create a new screenshot file");
    }
    finish(0, "Captured one disposable test window");
}

static void capture(NSString *bundle, NSString *title, NSString *path) {
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:YES
                                                 completionHandler:^(SCShareableContent *content, NSError *error) {
        if (error || !content) finish(1, "Could not list capture windows");
        NSMutableArray<SCWindow *> *matches = [NSMutableArray array];
        for (SCWindow *window in content.windows) {
            if ([window.title isEqualToString:title] && [window.owningApplication.bundleIdentifier isEqualToString:bundle]) {
                [matches addObject:window];
            }
        }
        if (matches.count != 1) finish(1, "Expected exactly one visible window with the specified test title");

        SCContentFilter *filter = [[SCContentFilter alloc] initWithDesktopIndependentWindow:matches[0]];
        SCStreamConfiguration *configuration = [SCStreamConfiguration new];
        configuration.width = (size_t)ceil(filter.contentRect.size.width * filter.pointPixelScale);
        configuration.height = (size_t)ceil(filter.contentRect.size.height * filter.pointPixelScale);
        configuration.ignoreShadowsSingleWindow = YES;
        configuration.showsCursor = NO;
        [SCScreenshotManager captureImageWithFilter:filter configuration:configuration
                                   completionHandler:^(CGImageRef image, NSError *captureError) {
            if (captureError || !image) finish(1, "Could not capture the test window");
            writePNG(image, path);
        }];
    }];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 20 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        finish(1, "Timed out waiting for ScreenCaptureKit");
    });
}

int main(void) {
    @autoreleasepool {
        NSArray<NSString *> *args = NSProcessInfo.processInfo.arguments;
        if (args.count == 2 && [args[1] isEqualToString:@"status"]) {
            if (CGPreflightScreenCaptureAccess()) finish(0, "Screen Recording granted");
            finish(2, "Screen Recording requires owner approval");
        }
        if (args.count == 2 && [args[1] isEqualToString:@"request"]) {
            NSApplication *app = [NSApplication sharedApplication];
            if (CGRequestScreenCaptureAccess()) finish(0, "Screen Recording granted");
            puts("Screen Recording requires owner approval");
            fflush(stdout);
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 90 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
                [app terminate:nil];
            });
            [app run];
            finish(2, "Run status in a new instance after approving Screen Recording");
        }
        if (args.count != 5 || ![args[1] isEqualToString:@"capture"]) {
            finish(1, "Usage: status | request | capture BUNDLE_ID TEST_WINDOW_TITLE ABSOLUTE_PNG_PATH");
        }
        NSSet<NSString *> *allowedBundles = [NSSet setWithArray:@[@"com.openai.codex", @"com.anthropic.claudefordesktop"]];
        if (![allowedBundles containsObject:args[2]] || ![args[3] hasPrefix:@"Session Cockpit probe "] ||
            !args[4].isAbsolutePath || ![args[4].pathExtension isEqualToString:@"png"]) {
            finish(1, "Only named Codex and Claude test windows can be captured");
        }
        if (!CGPreflightScreenCaptureAccess()) finish(2, "Screen Recording requires owner approval");
        umask(0077);
        NSApplication *app = [NSApplication sharedApplication];
        dispatch_async(dispatch_get_main_queue(), ^{ capture(args[2], args[3], args[4]); });
        [app run];
        finish(1, "Desktop Probe stopped without a screenshot");
    }
}
