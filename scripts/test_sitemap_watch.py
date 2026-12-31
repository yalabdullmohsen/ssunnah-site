import unittest
from sitemap_watch import observe, check, state_valid, URL
def xml(path="/", last="2026-12-31"):
    return f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://ssunnah.com{path}</loc><lastmod>{last}</lastmod></url></urlset>'.encode()
class Watch(unittest.TestCase):
    def test_bootstrap_and_dedup(self):
        x=xml(); expected=observe(x)
        state,r,save=check(None,expected,lambda:x,100)
        self.assertEqual((r["status"],r["matches_checkout"],save),("bootstrap",True,True))
        self.assertTrue(state_valid(state))
        s,r,save=check(state,expected,lambda:x,400)
        self.assertEqual((s,r["status"],save),(state,"unchanged",False))
    def test_changed_or_outdated(self):
        x=xml(); s,_,_=check(None,observe(x),lambda:x,100)
        y=xml("/quran/")
        _,r,save=check(s,observe(x),lambda:y,400)
        self.assertEqual((r["status"],r["matches_checkout"],save),("changed",False,True))
    def test_unavailable_backoff_recovery(self):
        x=xml(); e=observe(x); s,_,_=check(None,e,lambda:x,100)
        def fail(): raise OSError()
        s2,r,save=check(s,e,fail,400)
        self.assertEqual((r["status"],s2["good"],save),("unavailable",s["good"],True))
        self.assertEqual(s2["retry_at"],1000)
        s3,r,save=check(s2,e,lambda:self.fail("fetch during backoff"),700)
        self.assertEqual((s3,r["status"],save),(s2,"backoff",False))
        s4,r,save=check(s2,e,lambda:x,1000)
        self.assertEqual((s4["failures"],r["status"],save),(0,"unchanged",True))
    def test_bad_public_scope(self):
        for path in ("/admin/","/quran/private/","/unknown/","/quran/../","/quran/?a=1"):
            with self.subTest(path=path), self.assertRaises(ValueError):
                observe(xml(path))
    def test_wrong_host_and_duplicate(self):
        x=xml()
        with self.assertRaises(ValueError): observe(x.replace(b"ssunnah.com",b"example.com"))
        with self.assertRaises(ValueError): observe(x.replace(b"</urlset>",x[x.index(b"<url>"):x.index(b"</urlset>")]+b"</urlset>"))
    def test_empty_and_malformed(self):
        for x in (b"",b"<html/>",b"<!DOCTYPE xml><urlset/>",xml(last="bad")):
            with self.assertRaises(ValueError): observe(x)
    def test_invalid_sitemap_not_deletion(self):
        x=xml(); e=observe(x); s,_,_=check(None,e,lambda:x,100)
        s2,r,_=check(s,e,lambda:xml("/portal/"),400)
        self.assertEqual((r["status"],s2["good"]),("unavailable",s["good"]))
if __name__=="__main__": unittest.main()
