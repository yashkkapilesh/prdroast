# Record the README demo GIF with vhs (https://github.com/charmbracelet/vhs):
#   vhs docs/demo.tape
Output docs/demo.gif
Set FontSize 15
Set Width 1200
Set Height 760
Set Theme "Catppuccin Mocha"
Set TypingSpeed 40ms

Type "npx prdroast examples/slop-prd.md --spice hot"
Enter
Sleep 4s
Type "clear && npx prdroast battle examples/*.md"
Enter
Sleep 4s
Type "npx prdroast examples/slop-prd.md --card roast.svg --badge -q"
Enter
Sleep 3s
