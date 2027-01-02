#import <UIKit/UIKit.h>
#include <stdlib.h>
#include <string.h>
#import "libstlocal.h"

static NSDictionary *invoke(NSString *path, NSDictionary *request, NSError **error) {
    NSData *encoded = request ? [NSJSONSerialization dataWithJSONObject:request options:0 error:error] : nil;
    if (request && !encoded) return nil;
    NSString *text = encoded ? [[NSString alloc] initWithData:encoded encoding:NSUTF8StringEncoding] : @"";
    char *raw = localCommand((char *)path.UTF8String, (char *)text.UTF8String);
    NSData *data = [NSData dataWithBytes:raw length:strlen(raw)];
    free(raw);
    return [NSJSONSerialization JSONObjectWithData:data options:0 error:error];
}

static BOOL writeJSON(NSDictionary *object, NSURL *url, NSError **error) {
    NSData *data = [NSJSONSerialization dataWithJSONObject:object options:0 error:error];
    return data && [data writeToURL:url options:NSDataWritingAtomic error:error];
}

static NSDictionary *runProbe(NSURL *folder, NSString *mode, NSError **error) {
    NSFileManager *files = NSFileManager.defaultManager;
    NSURL *database = [folder URLByAppendingPathComponent:@"household.db"];
    if (![files fileExistsAtPath:database.path]) {
        NSURL *seed = [NSBundle.mainBundle URLForResource:@"household" withExtension:@"db"];
        NSData *data = [NSData dataWithContentsOfURL:seed options:0 error:error];
        if (!data || ![data writeToURL:database options:NSDataWritingAtomic error:error]) return nil;
    }
    NSURL *journal = [folder URLByAppendingPathComponent:@"receipt.json"];
    NSData *saved = [NSData dataWithContentsOfURL:journal];
    NSDictionary *previous = saved ? [NSJSONSerialization JSONObjectWithData:saved options:0 error:error] : nil;
    if (saved && !previous) return nil;
    NSDictionary *view = invoke(database.path, previous[@"request"], error);
    if (!view || [view[@"Error"] length]) return view;
    if (previous && ![view[@"Receipt"] isEqual:previous[@"receipt"]]) {
        return @{@"Error": @"Ontvangstbewijs gewijzigd na herstart"};
    }
    if ([mode isEqual:@"done"] || [mode isEqual:@"undo"]) {
        NSDictionary *state = view[@"State"];
        NSDictionary *request = @{
            @"ID": NSUUID.UUID.UUIDString, @"Kind": mode,
            @"Epoch": state[@"Epoch"], @"Version": state[@"Task"][@"Version"]
        };
        view = invoke(database.path, request, error);
        if (!view || [view[@"Error"] length]) return view;
        if (!writeJSON(@{@"request": request, @"receipt": view[@"Receipt"]}, journal, error)) return nil;
    }
    return view;
}

@interface ProbeDelegate : UIResponder <UIApplicationDelegate>
@property(nonatomic, strong) UIWindow *window;
@end

@implementation ProbeDelegate
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    (void)application;
    (void)options;
    NSError *error = nil;
    NSURL *folder = [NSFileManager.defaultManager URLForDirectory:NSApplicationSupportDirectory
        inDomain:NSUserDomainMask appropriateForURL:nil create:YES error:&error];
    NSString *mode = NSProcessInfo.processInfo.arguments.lastObject;
    NSDictionary *result = folder ? runProbe(folder, mode, &error) : nil;
    if (!result) result = @{@"Error": error.localizedDescription ?: @"Lokale proef mislukt"};
    if (folder) writeJSON(result, [folder URLByAppendingPathComponent:@"result.json"], nil);

    UIViewController *screen = [UIViewController new];
    screen.view.backgroundColor = UIColor.systemBackgroundColor;
    UILabel *label = [[UILabel alloc] initWithFrame:CGRectInset(UIScreen.mainScreen.bounds, 24, 120)];
    label.textColor = UIColor.labelColor;
    label.numberOfLines = 0;
    NSDictionary *task = result[@"State"][@"Task"];
    label.text = [result[@"Error"] length] ? result[@"Error"] :
        [NSString stringWithFormat:@"%@\nStatus: %@", task[@"Title"], task[@"Status"]];
    [screen.view addSubview:label];
    self.window = [[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
    self.window.rootViewController = screen;
    [self.window makeKeyAndVisible];
    return YES;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool {
        return UIApplicationMain(argc, argv, nil, NSStringFromClass(ProbeDelegate.class));
    }
}
