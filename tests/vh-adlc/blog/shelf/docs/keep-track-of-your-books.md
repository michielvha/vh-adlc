# Keep track of your books with Shelf

This guide takes you from an empty list to a list of your own books that knows who borrowed which one. You add books, lend one, get it back, and save a copy of the list. It takes about ten minutes. The examples use three books. Replace them with your own titles when you work on your real list.

## Before you start

You need a terminal on macOS or Linux and a copy of the Shelf project. Shelf is a single shell script, so there is nothing to install or build.

Open the terminal in the project folder, the one that contains the `shelf` file. Run every command in this guide from that folder. Shelf keeps your books in a file called `shelf.txt` in the folder you run it from. If you change folders halfway, you start a second, empty list.

Check that Shelf runs:

```sh
./shelf
```

It answers with the commands it knows:

```text
usage: shelf add|list|find|lend|return|remove|backup|page
```

If the terminal says `permission denied`, make the file executable with `chmod +x shelf` and run the command again.

## Add your first books

Give `add` the title of a book. Put the title between double quotes, because Shelf reads a title without quotes as separate words and keeps only the first one.

```sh
./shelf add "The Left Hand of Darkness"
./shelf add "Invisible Cities"
./shelf add "The Summer Book"
```

Shelf confirms each title:

```text
Added "The Left Hand of Darkness".
Added "Invisible Cities".
Added "The Summer Book".
```

Each title can be on the shelf once. If you add a title that is already there, Shelf says so and leaves the list as it was. If you own two copies, add something that tells them apart, such as the year of the edition.

Do not use the `|` character in a title. Shelf uses it in `shelf.txt` to separate the title from the borrower.

## See what you have

Print the whole list with `list`:

```sh
./shelf list
```

The books appear in the order in which you added them:

```text
The Left Hand of Darkness
Invisible Cities
The Summer Book
```

When the list gets long, look for a word with `find`. Capital letters make no difference, and a part of a word is enough.

```sh
./shelf find summer
```

```text
The Summer Book
```

If `find` prints nothing, no title contains that word. Try a shorter part of the title.

## Lend a book

When someone borrows a book, give `lend` the title and the name of the person, in that order. Write the title exactly as `list` prints it, capital letters included.

```sh
./shelf lend "Invisible Cities" "Mei"
```

```text
Lent "Invisible Cities" to Mei.
```

Now check the list again:

```sh
./shelf list
```

The borrower stands behind the title:

```text
The Left Hand of Darkness
Invisible Cities (lent to Mei)
The Summer Book
```

If Shelf answers `no book called`, the title differs from the one on the shelf. Copy it from the output of `list` and run the command again.

Lending a book that is already out replaces the name of the borrower, without a warning. Shelf remembers one borrower for each book and keeps no history, so look at the list first when you are not sure where a book is.

## Get a book back

Use `return` when the book is on your shelf again:

```sh
./shelf return "Invisible Cities"
```

```text
"Invisible Cities" is back.
```

The name of the borrower disappears from the list, and the book stays. You can run `return` for a book that was never lent. Nothing changes in that case.

## Save a copy of the list

Make a copy before you change many books at once. Shelf has no undo, and `shelf.txt` is the only place where it keeps your list.

```sh
./shelf backup shelf-copy.txt
```

```text
Saved a copy in shelf-copy.txt.
```

Shelf refuses to write over a file that exists, so an old copy is safe. Use a new name each time, for example one with the date in it.

To go back to a copy, put it in the place of the current list:

```sh
cp shelf-copy.txt shelf.txt
```

This replaces the whole list. Every change you made after the copy is gone, so save the current list under another name first if you may need it.

## Remove a book

When you sell a book or give it away, take it off the list:

```sh
./shelf remove "The Summer Book"
```

```text
Removed "The Summer Book".
```

Shelf asks no question before it removes the book. If you removed the wrong one, add it again. It then stands at the end of the list. If it was lent, lend it again too, because Shelf forgot the name of the borrower.

## Keep more than one list

Shelf uses `shelf.txt` unless the variable `SHELF_FILE` names another file. Set it in front of a command to use a second list for that command only:

```sh
SHELF_FILE=comics.txt ./shelf add "Persepolis"
```

```text
Added "Persepolis".
```

Your first list stays as it was. To work on the second list for a while, set the variable once for the terminal window with `export SHELF_FILE=comics.txt`. Close the window, or run `unset SHELF_FILE`, to go back to the first one.

## Move the list to another computer

Everything Shelf knows is in `shelf.txt`. Copy the project folder and that file to the other computer, and the list is there with its borrowers. The two lists do not update each other afterwards. Pick one computer for your changes, and copy the file again when you want the other one to catch up.

You can open `shelf.txt` in a text editor to read it, but make your changes with the commands. They check a title before they change anything, and an editor does not.

## Check your list

You now have a list with two books and a copy with three. Run `list` one last time to see where you are:

```sh
./shelf list
```

```text
The Left Hand of Darkness
Invisible Cities
```

From here, add your own books and remove the two examples. Save a copy of the list whenever you have added more titles than you want to type again.
